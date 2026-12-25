const fs=require('fs'),path=require('path'),crypto=require('crypto'),cp=require('child_process');
const root=path.resolve(__dirname,'..'),checkOnly=process.argv.includes('--check'),base=process.argv.find(x=>x.startsWith('--base='))?.slice(7);
const read=n=>fs.readFileSync(path.join(root,n),'utf8').replace(/^\uFEFF/,'');
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const results=[];
const check=(name,ok,detail='')=>results.push({name,status:ok?'passed':'failed',detail});
const skip=(name,detail)=>results.push({name,status:'skipped',detail});
// 版本號唯一來源是 directing.md 第一行；其他部署檔須寫同一個版本。
const titleVersion=t=>t.match(/^# .* v(\d+\.\d+\.\d+)\s*$/m)?.[1],version=titleVersion(read('directing.md'));
const dataFiles=['characters.json','pipeline.json','preferences.json'],deployed=['00_GPT_系統提示.md','00_Claude_系統提示.md','directing.md',...dataFiles];
const otherVersion=dataFiles.filter(n=>JSON.parse(read(n))._meta.version!==version);
check('部署檔版本號一致',!!version&&otherVersion.length===0,otherVersion.join('、'));
check('修訂說明第一行為目前版本',read('本次修訂說明.md').startsWith('# v'+version+'｜'));
const common=read('維護資料/入口共用規則.md');
for(const platform of ['GPT','Claude']){
 const entry='00_'+platform+'_系統提示.md';
 const text='# ANIMA Compiler — '+platform+' 系統提示 v'+version+'\n\n'+common+'\n\n'+read('維護資料/'+platform+'適配.md');
 if(!checkOnly)fs.writeFileSync(path.join(root,entry),text,'utf8');
 check(platform+' 入口與來源一致',read(entry)===text);
 check(platform+' 文字交付及來源維護邊界',text.includes('不呼叫圖片生成')&&text.includes('衍生檔')&&text.includes('_meta'));
 const run=cp.spawnSync(process.execPath,[path.join(__dirname,'核心檢查.cjs'),'--platform='+platform,...(checkOnly?['--check']:[])],{encoding:'utf8'});
 process.stdout.write(run.stdout||'');if(run.stderr)process.stderr.write(run.stderr);
 check(platform+' 專案核心檢查',run.status===0);
}
const cases=JSON.parse(read('驗收/模型測試案例.json'));
let doc='# 模型驗收案例\n\n本檔由模型測試案例.json產生，不手改。使用專案模式：00入口及三份正式附件，ART 系列分別測試附與不附 preferences.json；完整載入版停止維護。\n\n狀態：'+cases.model_execution_status+'（逐案結果見 驗收/模型測試紀錄.json）。測試時不要把判準提供給受測模型；逐輪保存回覆與工具活動。\n\n## 冒煙順序\n\n先跑全部critical，再跑其餘指定案例：\n\n'+cases.smoke_case_ids.join('、')+'\n\n## 全部案例\n';
for(const c of cases.cases){doc+='\n### '+c.id+' '+c.name+'（'+c.severity+'）\n\n';c.turns.forEach((t,i)=>{doc+='第'+(i+1)+'輪：'+t+'\n\n';});doc+='判準：\n\n'+c.assertions.map(x=>'- '+x).join('\n')+'\n';}
const md='驗收/模型驗收案例.md';if(!checkOnly)fs.writeFileSync(path.join(root,md),doc,'utf8');
check('案例及統一說明同步',cases.cases.length===102&&Array.from({length:10},(_,i)=>"ART"+String(i+1).padStart(2,"0")).every(id=>cases.cases.some(c=>c.id===id))&&read(md)===doc);
const manifest=JSON.parse(read('維護資料/current_source_manifest.json'));
check('正式來源與清單一致',manifest.files.every(f=>fs.existsSync(path.join(root,f.name))&&hash(path.join(root,f.name))===f.sha256));
const missing=(manifest.required_files||[]).filter(n=>!fs.existsSync(path.join(root,n)));
check('清單所列其他檔案皆存在',!!manifest.required_files?.length&&missing.length===0,missing.join('、'));
check('證據檔納入清單',manifest.files.some(f=>f.name==='observations.md')&&manifest.files.some(f=>f.name==='preferences.json'));
// 用 git 比對基準版本，避免同一版本號出現兩份內容。
if(!base)skip('部署檔有改就升版','未指定 --base；未執行，不計為通過');
else{
 const show=n=>cp.spawnSync('git',['show',base+':'+n],{cwd:root}),old=show('directing.md');
 const changed=deployed.filter(n=>{const r=show(n);return r.status!==0||!r.stdout.equals(fs.readFileSync(path.join(root,n)));});
 const oldVersion=old.status===0?titleVersion(old.stdout.toString('utf8')):undefined;
 check('部署檔有改就升版',!!oldVersion&&(changed.length===0||oldVersion!==version),oldVersion?'基準 v'+oldVersion+'；內容有改：'+(changed.join('、')||'無'):'無法讀取基準 '+base);
}
if(!manifest.source||!fs.existsSync(manifest.source))skip('外部來源包核對','未設定或無法存取外部來源；未執行，不計為通過');
else check('外部來源包核對',manifest.files.every(f=>fs.existsSync(path.join(manifest.source,f.name))&&hash(path.join(manifest.source,f.name))===f.sha256));
const out={checked_at:new Date().toISOString(),version,passed:results.filter(x=>x.status==='passed').length,failed:results.filter(x=>x.status==='failed').length,skipped:results.filter(x=>x.status==='skipped').length,total:results.length,results,model_execution_status:cases.model_execution_status};
if(!checkOnly)fs.writeFileSync(path.join(root,'驗收/平台入口檢查結果.json'),JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));if(out.failed)process.exitCode=1;
