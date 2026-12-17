import {chromium} from '@playwright/test'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {strict as assert} from 'node:assert'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:960,height:540}})
 await page.route('https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js',r=>r.fulfill({path:resolve('node_modules/gsap/dist/gsap.min.js'),contentType:'text/javascript'}))
 await page.goto(pathToFileURL(resolve('apps/liuzu-cloud-tour/media/hero-motion/index.html')).href)
 await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
 async function sample(t){
  await page.evaluate(t=>window.__timelines['hero-cloud-loop'].pause(t).time(),t)
  return page.screenshot()
 }
 await sample(1); // initialize lazy transforms before measuring both endpoints
 const first=await sample(0), middle=await sample(5), last=await sample(10)
 assert(!first.equals(middle),'No visible motion')
 assert(first.equals(last),'Loop seam detected between 0s and 10s')
 console.log('Cloud loop verified: decoded artwork, matching endpoints and distinct midpoint')
}finally{await browser.close()}
