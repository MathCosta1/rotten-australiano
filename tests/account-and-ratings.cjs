const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const { readFileSync } = require('node:fs')
const http = require('node:http')
const path = require('node:path')

const mockStore = `
let listener;
let ratings = [{id:1,title:'Duna',name:'Minha nota',average:8},{id:2,title:'Duna',name:'Outra pessoa',average:9}];
export const auth = {
 onAuthStateChange(callback){listener=callback;callback('INITIAL_SESSION',null)},
 async signInWithPassword({password}){
  if(password==='errada')return {error:{code:'invalid_credentials'}};
  listener('SIGNED_IN',{user:{id:'one'}});
  return {data:{session:{user:{id:'one'}}}};
 },
 async signUp(){return {data:{user:{identities:[]},session:null}}},
 async signOut(){listener('SIGNED_OUT',null);return {}}
};
export async function loadRatings(){return ratings.slice()}
export async function ownRatingIds(){return new Set([1])}
export async function deleteRating(id){ratings=ratings.filter(row=>row.id!==id)}
export async function saveRating(){}
`

;(async () => {
 const server=http.createServer((req,res)=>{
  try {
   const filename=req.url.split('?')[0]==='/'?'index.html':req.url.split('?')[0].slice(1)
   const types={'.js':'application/javascript','.css':'text/css','.html':'text/html','.png':'image/png'}
   res.setHeader('Content-Type',types[path.extname(filename)]||'text/plain')
   res.end(readFileSync(path.join(__dirname,'../dist',filename)))
  }catch{res.writeHead(404);res.end()}
 })
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']})
 try {
  const page=await browser.newPage({viewport:{width:390,height:800}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/ratings-store.js',r=>r.fulfill({contentType:'application/javascript',body:mockStore}))
  await page.goto('http://127.0.0.1:'+server.address().port)
  await page.locator('#account-details summary').click()
  await page.locator('#account-email').fill('teste@example.com')
  await page.locator('#account-password').fill('errada')
  await page.getByRole('button',{name:'Entrar',exact:true}).click()
  await page.getByText('E-mail ou senha incorretos.',{exact:false}).waitFor()
  await page.locator('#account-password').fill('senha-teste')
  await page.getByRole('button',{name:'Criar conta',exact:true}).click()
  await page.getByText('Este e-mail pode já ter uma conta.',{exact:false}).waitFor()
  await page.getByRole('button',{name:'Entrar',exact:true}).click()
  await page.locator('#account-session').waitFor()
  await page.getByRole('button',{name:'Sair',exact:true}).click()
  await page.locator('#account-email').fill('teste@example.com')
  await page.locator('#account-password').fill('senha-teste')
  await page.getByRole('button',{name:'Entrar',exact:true}).click()
  await page.locator('#account-session').waitFor()
  await page.getByRole('link',{name:'Notas por filme'}).click()
  await page.getByRole('button',{name:'Excluir minha avaliação de Duna'}).waitFor()
  assert.equal(await page.locator('.delete-rating').count(),1)
  page.once('dialog',d=>d.dismiss())
  await page.locator('.delete-rating').click()
  assert.equal(await page.locator('.film-card li').count(),2)
  page.once('dialog',d=>d.accept())
  await page.locator('.delete-rating').click()
  await page.getByText('Avaliação excluída.',{exact:true}).waitFor()
  await page.waitForFunction(()=>document.querySelectorAll('.film-card li').length===1)
  assert.match(await page.locator('#saved-ratings').innerText(),/Outra pessoa/)
  await page.getByRole('link',{name:'Avaliar filme',exact:true}).click()
  await page.selectOption('#film-picker','Duna')
  assert.equal(await page.inputValue('#film'),'Duna')
  await page.selectOption('#film-picker','')
  await page.getByRole('radiogroup',{name:'Roteiro',exact:true}).getByRole('radio',{name:'0 de 10',exact:true}).check()
  await page.getByRole('radiogroup',{name:'Direção',exact:true}).getByRole('radio',{name:'10 de 10',exact:true}).check()
  assert.equal(await page.locator('#average').innerText(),'5,0')
  for(const width of [320,390,768,1440]){
   await page.setViewportSize({width,height:800})
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  }
  assert.deepEqual(errors,[])
  console.log('PASS — login, senha incorreta, cadastro repetido, saída, seleção de filmes, média, exclusão/cancelamento e responsividade. Auth simulado.')
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
})().catch(error=>{console.error(error);process.exitCode=1})
