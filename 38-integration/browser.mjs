import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const packages=createRequire(resolve(process.env.BROWSER_TOOLS||'.','package.json'))
const c=(await import(packages.resolve('@sparticuz/chromium'))).default
const {chromium}=packages('playwright-core')
import {readFileSync} from 'node:fs'
const {launch}=await import(process.cwd()+'/36-api/server.mjs')
const server=await launch(JSON.parse(readFileSync('21-interoperability/store.json')),':memory:')
const browser=await chromium.launch({executablePath:await c.executablePath(),args:c.args})
try{
const p=await browser.newPage({viewport:{width:1260,height:1040}});p.setDefaultTimeout(3500)
p.on('pageerror',e=>console.log(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,100))})
await p.goto(server.base+'/#'+server.keys.manager)
let click=async name=>p.getByRole('button',{name,exact:true}).click(),seen=async t=>p.getByText(t,{exact:true}).first().waitFor()
await click('Ask the yard');await seen('$14.31')
if(process.env.PREVIEW_PNG)await p.screenshot({path:process.env.PREVIEW_PNG,fullPage:true})
for(let a of ['Simulate acceptance','Start virtual work','Send to inspection','Pass inspection','Record pickup'])await click(a)
await seen('CLOSED')
await click('Yard policy');await p.selectOption('#E01','included');await click('Preview policy');await click('Publish locally');await seen('Publication 2')
await click('Job desk');await click('New project');await click('Ask the yard');await seen('$13.81')
await p.selectOption('#model','playhouse');await p.selectOption('#precision','close')
await p.locator('input[value=E07]').uncheck();await click('Ask the yard');await seen('$96.56')
await p.setViewportSize({width:390,height:860});assert.equal(await p.evaluate(()=>document.body.scrollWidth),390)
await click('Inventory');await p.fill('#batch','sku,on_hand,price_cents\nSPF-2X4-8,3,425');await click('Preview rows');await click('Publish locally');await seen('$4.25')
await click('Simulate order');await click('Receive stock');await seen('RECEIVED')
await click('Activity');await seen('Internal updates · local only')
await click('Connections');await seen('DoorDash Drive access ↗')
await p.goto(server.base+'/#'+server.keys.reviewer)
await p.reload()
await seen('reviewer')
assert.equal(await p.getByRole('button',{name:'Yard policy'}).count(),0)
assert.equal(await p.getByRole('button',{name:'Ask the yard'}).count(),0)
console.log('browser passed')
}finally{await browser.close();await server.close()}
