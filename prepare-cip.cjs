const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {sources,audit,leads}=require('./cip');
function load(dir=path.join(require('node:os').homedir(),'Downloads')){
 return sources.map(([kind,name,hash])=>{
   const bytes=fs.readFileSync(path.join(dir,name));
   if(crypto.createHash('sha256').update(bytes).digest('hex')!==hash)throw Error('Different bytes for '+kind+'. Do not mix versions.');
   return JSON.parse(bytes);
 });
}
function bundle(files){return 'window.cipLocal='+JSON.stringify(files)+';\n'}
if(require.main===module){
 const files=load(process.argv[2]),{summary,traces}=audit(files);
 console.log(JSON.stringify(summary,null,2),leads(traces.find(t=>t.c.part_id==='300048'),traces));
 fs.writeFileSync(path.join(__dirname,'cip-local.js'),bundle(files));
}
module.exports={load,bundle};
