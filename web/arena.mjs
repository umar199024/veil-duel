import { BrowserProvider, Contract, ContractFactory, isAddress, getAddress } from './vendor/ethers.min.js';
import { ABI } from './contract.mjs';
import { BYTECODE, RUNTIME } from './deploy-artifact.mjs';

const $=id=>document.getElementById(id);
const chain=11155111n;
const selects=[...document.querySelectorAll('.move-select')];
const query=new URLSearchParams(location.search);
$('contract').value=query.get('contract')||'';
$('room').value=query.get('duel')||'';
let provider, signer, account, contract, duelId, sdk, busy=false;
const readable=e=>e?.code===4001||e?.code==='ACTION_REJECTED'?'Cancelled in your wallet.':(e.shortMessage||e.message||'Unexpected error.').slice(0,300);
function notice(text){$('notice').textContent=text}
async function updateNetwork(){
 if(!provider || (await provider.getNetwork()).chainId!==chain) throw Error('Switch your wallet to Ethereum Sepolia.');
 if(getAddress(await signer.getAddress())!==account) throw Error('Wallet changed. Refresh and reconnect.');
}
function run(el,job){
 $(el).onclick=async()=>{
  if(busy)return;
  busy=true;
  try{await job()}catch(e){notice(readable(e))}finally{busy=false}
 };
}
function setContract(address){
 $('contract').value=address;
 $('explorer').href='https://sepolia.etherscan.io/address/'+address;
 $('rooms').hidden=false;
}
async function load(address) {
 await updateNetwork();
 if(!isAddress(address))throw Error('Enter a valid contract address.');
 const code=await provider.getCode(address);
 if(code.toLowerCase()!==RUNTIME.toLowerCase())throw Error('That address does not match this Veil Duel build on Sepolia.');
 contract=new Contract(address,ABI,signer);
 duelId=undefined;$('duel').hidden=true;
 setContract(address);
}
async function getSDK(){
 if(!sdk){
  const {initSDK,createInstance,SepoliaConfig}=await import('./vendor/relayer-sdk-js.js');
  await initSDK({thread:0});
  // Use an explicit EIP-1193 adapter for injected wallet proxies.
  const sdkProvider={request:({method,params})=>provider.send(method,params??[])};
  sdk=await createInstance({...SepoliaConfig,network:sdkProvider});
 }
 return sdk;
}
async function update(){
 if(!contract||!duelId)return;
 const d=await contract.state(duelId);
 const p=Number(d.phase);
 if(!p)throw Error('That duel does not exist.');
 const expired=Number(d.deadline)*1000<=Date.now(), both=d.aLocked&&d.bLocked;
 const own=(account===d.p1&&!d.aLocked)||(account===d.p2&&!d.bLocked);
 $('duel').hidden=false;
 $('duel-title').textContent='Duel #'+duelId;
 $('duel-state').textContent=p===1?(both?'Both lineups locked. Ready to compute.':expired?'Lock window expired.':`Player 1: ${d.aLocked?'locked':'waiting'}. Player 2: ${d.bLocked?'locked':'waiting'}.`):p===2?'Result encrypted. Ready to verify its decryption proof.':p===3?['Verified result: draw.','Verified result: Player 1 wins.','Verified result: Player 2 wins.'][Number(d.result)]:'Duel closed without a result.';
 $('choose').hidden=!(p===1&&!expired&&own);
 $('compute').hidden=!(p===1&&both);
 $('settle').hidden=p!==2;
 $('expire').hidden=!(p===1&&expired&&!both);
 return d;
}
async function receipt(tx){notice('Waiting for Sepolia confirmation…');return await tx.wait()}
run('connect',async()=>{
 if(!window.ethereum)throw Error('No wallet detected. Open in a wallet browser or install a browser wallet.');
 notice('Waiting for wallet approval…');
 await window.ethereum.request({method:'eth_requestAccounts'});
 if((await window.ethereum.request({method:'eth_chainId'}))!=='0xaa36a7'){
  await window.ethereum.request({method:'wallet_switchEthereumChain',params:[{chainId:'0xaa36a7'}]});
 }
 provider=new BrowserProvider(window.ethereum);signer=await provider.getSigner();
 account=getAddress(await signer.getAddress());
 await updateNetwork();
 $('account').textContent='Sepolia wallet: '+account.slice(0,8)+'…'+account.slice(-4);
 $('use').disabled=$('deploy').disabled=false;
 notice('Connected to Sepolia. Load a Veil Duel contract or deploy your own.');
 if(query.has('contract')){
  await load($('contract').value.trim());
  if(/^[1-9][0-9]*$/.test($('room').value)){duelId=BigInt($('room').value);await update();notice('Duel loaded.')}
 }
});
if(window.ethereum?.on){
 for(const ev of ['accountsChanged','chainChanged'])window.ethereum.on(ev,()=>{
  if(signer){notice('Wallet changed. Refresh and reconnect before continuing.');$('rooms').hidden=$('duel').hidden=true;account=undefined;$('use').disabled=$('deploy').disabled=true;}
 });
}
run('deploy',async()=>{
 await updateNetwork();
 if(await provider.getBalance(account)===0n)throw Error('This wallet needs Sepolia test ETH. Do not use mainnet funds.');
 notice('Review the Sepolia deployment in your wallet.');
 const c=await new ContractFactory(ABI,BYTECODE,signer).deploy();
 await c.waitForDeployment();
 await load(await c.getAddress());
 notice('Veil Duel is deployed: '+await c.getAddress());
});
run('use',async()=>{await load($('contract').value.trim());notice('Verified Veil Duel contract loaded.')});
run('create',async()=>{
 await updateNetwork();
 const opponent=$('opponent').value.trim();
 if(!isAddress(opponent)||getAddress(opponent)===account)throw Error('Enter a different, valid Sepolia wallet address.');
 notice('Approve the duel creation in your wallet.');
 const r=await receipt(await contract.create(opponent));
 const event=r.logs.map(l=>{try{return contract.interface.parseLog(l)}catch{return null}}).find(l=>l?.name==='Created');
 if(!event)throw Error('Duel creation was confirmed but its ID was not found.');
 duelId=event.args.id;$('room').value=String(duelId);await update();notice('Duel created. Copy the duel link to invite your opponent.');
});
run('open',async()=>{
 if(!/^[1-9][0-9]*$/.test($('room').value))throw Error('Enter a valid duel number.');
 duelId=BigInt($('room').value);$('duel').hidden=true;await update();notice('Duel loaded.');
});
run('refresh',async()=>{await update();notice('Duel state refreshed.')});
run('share',async()=>{
 const link=new URL(location.href);
 link.search=new URLSearchParams({contract:await contract.getAddress(),duel:String(duelId)});
 try{await navigator.clipboard.writeText(String(link));notice('Duel link copied. The site must be accessible to your opponent.')}
 catch{notice(String(link))}
});
run('lock',async()=>{
 await updateNetwork();
 if(selects.some(s=>s.value===''))throw Error('Choose one move in each lane.');
 if((await provider.getBalance(account))===0n)throw Error('This wallet needs Sepolia test ETH before locking.');
 notice('Encrypting your lineup locally. This can take a moment…');
 const input=(await getSDK()).createEncryptedInput(await contract.getAddress(),account);
 for(const s of selects)input.add8(Number(s.value));
 const result=await input.encrypt();
 await updateNetwork();
 notice('Review the encrypted lineup transaction in your wallet.');
 await receipt(await contract.lockMoves(duelId,result.handles,result.inputProof));
 selects.forEach(s=>{s.value=''});await update();notice('Lineup locked. Your moves were not sent in plaintext.');
});
run('compute',async()=>{
 await updateNetwork();notice('Approve the encrypted computation in your wallet.');
 await receipt(await contract.compute(duelId));await update();notice('Encrypted result ready. Neither player can change their lineup.');
});
run('settle',async()=>{
 await updateNetwork();const d=await contract.state(duelId);
 notice('Requesting proof for the result only. If the relayer is still computing, refresh and try again shortly.');
 const p=await (await getSDK()).publicDecrypt([d.resultHandle]);
 await updateNetwork();notice('Review the proof verification transaction in your wallet.');
 await receipt(await contract.settle(duelId,p.abiEncodedClearValues,p.decryptionProof));await update();notice('Result verified onchain.');
});
run('expire',async()=>{await updateNetwork();await receipt(await contract.expire(duelId));await update();notice('Expired duel closed.')});
