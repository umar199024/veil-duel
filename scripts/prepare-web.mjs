import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const require=createRequire(import.meta.url);
const existsRoot=dirname(require.resolve('@zama-fhe/relayer-sdk/package.json'));
const ethersRoot=join(dirname(require.resolve('ethers')),'..');
const dir=join(root,'web','vendor'); mkdirSync(dir,{recursive:true});
for(const name of ['kms_lib_bg.wasm','tfhe_bg.wasm','workerHelpers.js'])copyFileSync(join(existsRoot,'bundle',name),join(dir,name));
const sdk=readFileSync(join(existsRoot,'bundle','relayer-sdk-js.js'),'utf8')
 .replace('fetch("/workerHelpers.js")','fetch(new URL("./workerHelpers.js",import.meta.url))')
 .replaceAll(/"\/(workerHelpers\.js|tfhe_bg\.wasm|kms_lib_bg\.wasm)"/g,'"./$1"');
writeFileSync(join(dir,'relayer-sdk-js.js'),sdk);
copyFileSync(join(existsRoot,'LICENSE'),join(dir,'Zama-LICENSE.txt'));
copyFileSync(join(ethersRoot,'dist','ethers.min.js'),join(dir,'ethers.min.js'));
copyFileSync(join(ethersRoot,'LICENSE.md'),join(dir,'Ethers-LICENSE.md'));
