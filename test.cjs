const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(fs.existsSync('dist/signup.js') ? 'dist/signup.js' : 'signup.js', 'utf8');
function fakeForm() {
  const items = { 'input[type=email]': {value:'demo@example.com'}, 'button[type=submit]': {disabled:false,textContent:'Subscribe'}, '[data-signup-status]': {textContent:''}, '[data-signup-fallback]': {hidden:true,addEventListener(){}} };
  return { items, action:'https://example.substack.com/welcome', querySelector:s=>items[s], reportValidity:()=>true, addEventListener:(name,fn)=>{ if(name==='submit')this /* no op */; }, dispatchEvent(){}, setAttribute(){}, removeAttribute(){} };
}
async function run(state, fetcher, options={}) {
  const calls=[]; let submits=0;
  const form=fakeForm();
  form.addEventListener=(name,fn)=>{if(name==='submit'){form.submit=fn;submits++;}};
  const ctx={window:{},document:{readyState:'complete',querySelectorAll:()=>[],querySelector:()=>form},location:{href:'https://embed.example/'},URL,URLSearchParams,AbortController,setTimeout,clearTimeout,console,CustomEvent:class{},fetch:fetcher};
  vm.runInNewContext(source,ctx);
  const hooks=Object.fromEntries(['onStart','onAccepted','onUnconfirmed','onError','onComplete'].map(name=>[name,(r,ui)=>{calls.push([name,r.state]);if(name==='onComplete')ui.button.textContent='✓';}]));
  const ui=ctx.window.SubstackSignup.mount(form,{...options,...hooks});
  ctx.window.SubstackSignup.mount(form,{});
  assert.equal(submits,1);
  await form.submit({preventDefault(){}});
  assert.equal(calls[0][1],'submitting');
  assert.equal(calls.at(-1)[1],state);
  assert.equal(ui.button.disabled,false);
  assert.equal(ui.button.textContent,'✓');
  assert.equal(ui.link.hidden,false);
  if(!options.demo)assert.equal(ui.link.href,'https://example.substack.com/welcome?email=demo%40example.com');
  console.log('PASS',state,options.demo?'(simulation)':'');
}
(async()=>{
  await run('accepted',async(url,req)=>{assert.equal(url.href,'https://example.substack.com/api/v1/free');assert.equal(req.body.get('email'),'demo@example.com');return {type:'cors',status:200,ok:true}});
  await run('rejected',async()=>({type:'cors',status:403,ok:false}));
  await run('unconfirmed',async()=>{throw new TypeError('CORS');});
  await run('unconfirmed',async()=>({type:'opaque',status:0,ok:false}));
  await run('unconfirmed',async()=>{assert.fail('Simulation must not fetch');},{demo:true});
})().catch(error=>{console.error(error);process.exitCode=1;});
