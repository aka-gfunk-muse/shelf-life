// Shelf Life test suite. No dependencies: run with `node tests/run-tests.js`.
// It loads the app script from index.html into a minimal DOM stub and
// exercises the real add / edit / group / sort / import / share code paths.
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const script = html.match(/<script>([\s\S]*)<\/script>/)[1];
const ids = [...new Set([...html.matchAll(/id="([^"]+)"/g)].map(m => m[1]))];

// Static checks: every element the script touches exists, seed is sanitized.
const used = [...new Set([...script.matchAll(/\$\("([^"]+)"\)/g)].map(m => m[1]))];
assert.deepStrictEqual(used.filter(u => !ids.includes(u)), [], "missing element ids");
assert.ok(html.includes("Example: Pasta"), "example seed present");
const vendorDir = path.join(__dirname, "..", "vendor");
assert.ok(fs.statSync(path.join(vendorDir, "barcode-detector-ponyfill.js")).size > 10000,
  "vendored barcode-detector ponyfill present");
assert.ok(fs.statSync(path.join(vendorDir, "zxing-reader-wasm.js")).size > 500000,
  "vendored zxing reader wasm present");
assert.ok(fs.existsSync(path.join(vendorDir, "LICENSE-barcode-detector")), "ponyfill license");
assert.ok(fs.existsSync(path.join(vendorDir, "LICENSE-zxing-wasm")), "zxing license");
assert.ok(html.includes("vendor/barcode-detector-ponyfill.js"), "fallback loads vendored ponyfill");
assert.ok(html.includes("vendor/zxing-reader-wasm.js"), "fallback loads vendored wasm");
assert.ok(!html.includes("cdn.jsdelivr"), "no CDN decoder");
assert.ok(html.includes('id="editScan"'), "edit screen has UPC scan button");
assert.ok(script.includes("UPC already in use"), "duplicate UPC guard on edit save");
assert.ok(html.includes("✓ Complete"), "count check-off button says Complete");
assert.ok(!html.includes("✓ Same"), "count check-off button no longer says Same");
assert.ok(html.includes('countDoneOpen=!countDoneOpen;render()'),
  "expanding Complete rebinds count handlers via full render");
const stepperHandler = script.match(/querySelectorAll\("\[data-d\]"\)[\s\S]*?save\(\)\}\);/)[0];
assert.ok(!stepperHandler.includes("markChecked"),
  "quantity stepper does not check count items off");
assert.ok(!html.includes("Great Value"), "no real inventory in public seed");
assert.ok(!script.includes("alert("), "no browser alerts; messages use the in-app dialog");
assert.ok(!script.replaceAll("askConfirm(","").includes("confirm("),
  "no browser confirms; questions use the in-app dialog");
assert.ok(html.includes("#msgModal{z-index:999}"),
  "message dialog stacks above the edit modal");
assert.ok(html.indexOf('id="msgModal"')>html.indexOf('id="editModal"'),
  "message dialog is last in the DOM so it paints on top");
assert.ok(html.includes("Things you own that do not get used up. Verify each one once a year."),
  "assets description is short and generic");
new vm.Script(script); // syntax check

const stub = `
class El{constructor(id){this.id=id||"";this.value="";this.style={};this.children=[];this.dataset={};this.className="";this.textContent="";this.checked=false;this.files=[]}
 set innerHTML(v){this._html=v;if(v==="")this.children=[]} get innerHTML(){return this._html||""}
 appendChild(c){this.children.push(c);return c} addEventListener(){} querySelectorAll(){return []}
 dispatchEvent(){if(this.oninput)this.oninput();return true}
 focus(){} select(){} click(){if(this.onclick)this.onclick()} remove(){}}
const els={};${JSON.stringify(ids)}.forEach(id=>els[id]=new El(id));
els.search.value="";els.catFilter.value="";els.groupBy.value="cat";els.sortBy.value="name";
const tabBtns=["inv","count","stats","assets","add","data"].map(t=>{const e=new El();e.dataset.tab=t;return e});
globalThis.document={getElementById:id=>els[id],createElement:()=>new El(),body:new El(),
 querySelectorAll:s=>s==="[data-tab]"?tabBtns:s==="[data-group]"?els.list.children.filter(c=>c.dataset.group):[]};
const lsData={};globalThis.localStorage={getItem:k=>lsData[k]??null,
 setItem:(k,v)=>lsData[k]=v,removeItem:k=>delete lsData[k]};
let alerts=[],shared=null,copied=null;
globalThis.alert=m=>alerts.push(m);globalThis.confirm=()=>true;
Object.defineProperty(globalThis,"navigator",{configurable:true,value:{
 canShare:o=>!!o.files,share:async o=>{shared=o},
 clipboard:{writeText:async t=>{copied=t}}}});
globalThis.Event=class{};globalThis.URL={createObjectURL:()=>"blob:x"};
globalThis.Blob=class{};globalThis.fetch=async()=>{throw new Error("offline")};
`;

const tests = `
const assert=globalThis.__assert;
(async()=>{
 let passed=0;const ok=(name,fn)=>{fn();passed++;console.log("ok -",name)};

 ok("starter inventory loads",()=>assert.strictEqual(items.length,3));
 ok("Medicine is a built-in category",()=>assert.ok(allCats().includes("Medicine")));

 // Add with a brand-new category
 els.upc.value="123456";els.newName.value="Ibuprofen 200mg";
 els.newCat.value="__new";els.newCatName.value="First aid";
 els.newLoc.value="Medicine cabinet";els.newUse.value="Pain relief";
 els.newQty.value="1";els.newPackSize.value="1";
 els.newPackPrice.value="4.98";els.newPriceEach.value="4.98";
 els.addBtn.onclick();
 ok("custom category is created and saved",()=>{
  assert.strictEqual(items[0].cat,"First aid");
  assert.ok(JSON.parse(lsData["shelf-life-cats-v1"]).includes("First aid"))});

 // Pack pricing sync
 els.newPackSize.value="24";els.newPackPrice.value="12.57";els.newPackPrice.oninput();
 ok("pack price divides per unit",()=>assert.strictEqual(els.newPriceEach.value,0.5238));
 els.newPackSize.value="12";els.newPackSize.oninput();
 ok("changing pack size keeps price each steady",()=>assert.strictEqual(els.newPackPrice.value,6.29));

 // UPC memory prefill + duplicate merge
 await lookupUPC("123456");
 ok("known UPC prefills name, category, price",()=>{
  assert.strictEqual(els.newName.value,"Ibuprofen 200mg");
  assert.strictEqual(els.newCat.value,"First aid");
  assert.strictEqual(String(els.newPackPrice.value),"4.98")});
 const before=items.length;els.newQty.value="2";
 const dupP=els.addBtn.onclick();
 ok("duplicate UPC asks with clear button labels",()=>{
  assert.strictEqual(els.msgTitle.textContent,"Already in inventory");
  assert.strictEqual(els.msgYes.textContent,"Add to existing");
  assert.strictEqual(els.msgNo.textContent,"Separate batch")});
 els.msgYes.onclick();await dupP;
 ok("duplicate UPC merges instead of duplicating",()=>{
  assert.strictEqual(items.length,before);
  assert.strictEqual(items.find(x=>x.upc==="123456").qty,3)});

 // Restocking an archived item by name restores it with a fresh date.
 // The form is mostly blank (a quick manual restock), so the details on
 // file must survive; the archived quantity must not inflate the restore.
 items.unshift({name:"Old Soup",cat:"Pantry",subcat:"Boxed, canned & seasoning",
  location:"Pantry",use:"Dinner",notes:"low sodium",lowAt:2,
  expires:"2026-02-01",lastCounted:"2026-01-05",
  qty:2,price:1,added:"2026-01-01",archived:true,upc:""});
 els.upc.value="";els.newName.value="old soup";els.newCat.value="Meal ingredient";
 els.newSubcat.value="";els.newLoc.value="";els.newUse.value="";
 els.newNotes.value="";els.newExpires.value="";els.newLowAt.value="";
 els.newQty.value="3";els.newPackSize.value="1";
 els.newPackPrice.value="1.50";els.newPriceEach.value="1.50";
 const restoreP=els.addBtn.onclick();
 ok("archived same-name item offers restore",()=>{
  assert.strictEqual(els.msgTitle.textContent,"Archived item found");
  assert.strictEqual(els.msgYes.textContent,"Restore item");
  assert.strictEqual(els.msgNo.textContent,"Separate batch")});
 els.msgYes.onclick();await restoreP;
 ok("restored item is active with quantity and fresh date",()=>{
  const soups=items.filter(x=>x.name.toLowerCase()==="old soup");
  assert.strictEqual(soups.length,1);
  assert.strictEqual(soups[0].archived,false);
  assert.strictEqual(soups[0].qty,3);
  assert.strictEqual(soups[0].added,today())});
 ok("restore keeps details on file and clears stale expiry and count date",()=>{
  const soup=items.find(x=>x.name==="Old Soup");
  assert.strictEqual(soup.cat,"Pantry");
  assert.strictEqual(soup.subcat,"Boxed, canned & seasoning");
  assert.strictEqual(soup.location,"Pantry");
  assert.strictEqual(soup.use,"Dinner");
  assert.strictEqual(soup.notes,"low sodium");
  assert.strictEqual(soup.lowAt,2);
  assert.strictEqual(soup.price,1.5);
  assert.strictEqual(soup.expires,null);
  assert.strictEqual(soup.lastCounted,"")});
 items=items.filter(x=>x.name.toLowerCase()!=="old soup");

 // A consumable whose UPC matches an asset must not merge into the asset
 items.unshift({name:"Christmas Tree",cat:"Household",asset:true,qty:1,
  price:19.29,added:"2026-12-19",archived:false,upc:"999"});
 els.upc.value="999";els.newName.value="Tree-Shaped Snack";
 els.newCat.value="Snacks";els.newQty.value="2";els.newPackSize.value="1";
 els.newPackPrice.value="";els.newPriceEach.value="";
 await els.addBtn.onclick();
 ok("consumable UPC matching an asset stays a separate consumable",()=>{
  const tree=items.find(x=>x.name==="Christmas Tree");
  const snack=items.find(x=>x.name==="Tree-Shaped Snack");
  assert.strictEqual(tree.qty,1);
  assert.ok(snack&&!snack.asset&&snack.qty===2)});
 items=items.filter(x=>!["Christmas Tree","Tree-Shaped Snack"].includes(x.name));

 // Grouping, subcategories, sorting, collapsing, search
 items=[
  {name:"Pepsi Zero",cat:"Drinks",subcat:"Soda",qty:24,price:.52,packSize:24,added:"2026-12-18",archived:false},
  {name:"Diet Coke",cat:"Drinks",subcat:"Soda",qty:6,price:.62,packSize:24,added:"2026-12-10",archived:false},
  {name:"Milo Tea",cat:"Drinks",subcat:"Tea",qty:2,price:4.24,added:"2026-12-18",archived:false},
  {name:"Ibuprofen",cat:"Medicine",subcat:"Pain relief",location:"Medicine cabinet",qty:1,price:4.98,added:"2026-12-19",archived:false,upc:"123"},
  {name:"Pasta",cat:"Pantry",qty:2,price:1.25,added:"2026-12-18",archived:false}];
 prefs={collapsed:[]};els.groupBy.value="cat";els.sortBy.value="name";render();
 const labels=()=>els.list.children.map(c=>c.className==="groupHead"?("HEAD:"+c.dataset.group):
  c.className==="subHead"?("SUB:"+c.textContent):
  (c.innerHTML.match(/itemName">([^<]+)/)||[])[1]);
 ok("grouped by category with subcategory subheaders",()=>assert.deepStrictEqual(labels(),
  ["HEAD:Drinks","SUB:Soda","Diet Coke","Pepsi Zero","SUB:Tea","Milo Tea",
   "HEAD:Pantry","Pasta","HEAD:Medicine","SUB:Pain relief","Ibuprofen"]));
 prefs.sortBy="qtyAsc";render();
 ok("sort by quantity within groups",()=>
  assert.ok(labels().indexOf("Diet Coke")<labels().indexOf("Pepsi Zero")));
 els.list.children.find(c=>c.dataset.group==="Drinks").onclick();
 ok("group header collapses its section",()=>{
  assert.ok(!els.list.children.some(c=>c.innerHTML.includes("Pepsi Zero")));
  assert.ok(prefs.collapsed.includes("cat:Drinks"))});
 prefs.collapsed=[];els.search.value="soda";render();
 ok("search matches subcategory",()=>{
  assert.ok(els.list.children.some(c=>c.innerHTML.includes("Pepsi Zero")));
  assert.ok(!els.list.children.some(c=>c.innerHTML.includes("Milo Tea")))});
 els.search.value="";

 // Edit subcategory; quantity zero archives
 const ibu=items.findIndex(x=>x.upc==="123");openEdit(ibu);
 assert.strictEqual(els.editSubcat.value,"Pain relief");
 els.editSubcat.value="First aid";els.editSave.onclick();
 ok("subcategory is editable",()=>assert.strictEqual(items[ibu].subcat,"First aid"));
 openEdit(ibu);els.editQty.value="0";els.editSave.onclick();
 ok("zero quantity archives",()=>assert.strictEqual(items[ibu].archived,true));

 // Merge import keeps hand-added items and drops examples
 items=[{name:"Example: Pasta 16oz",cat:"Pantry",qty:2,price:1.25,added:"2026-01-01",archived:false},
  {name:"Ibuprofen",cat:"Medicine",qty:1,price:4.98,added:"2026-12-19",archived:false,upc:"123"}];
 els.importMerge.checked=true;els.importKeep.checked=false;
 els.importFile.files=[{text:async()=>JSON.stringify(
  [{name:"Real Pasta",cat:"Pantry",qty:2,price:1.25,added:"2026-12-18",archived:false,upc:""}])}];
 await els.importFile.onchange({target:els.importFile});
 await new Promise(r=>setTimeout(r,10));
 ok("merge import keeps hand-added, drops examples",()=>{
  assert.ok(items.some(x=>x.upc==="123"));
  assert.ok(!items.some(x=>x.name.startsWith("Example:")))});

 // Keep-quantities merge only fills in tags
 items=[{name:"Pepsi Zero",cat:"Drinks",qty:17,price:.55,added:"2026-12-18",archived:false,upc:""}];
 els.importKeep.checked=true;
 els.importFile.files=[{text:async()=>JSON.stringify(
  [{name:"Pepsi Zero",cat:"Drinks",subcat:"Soda",qty:24,price:.52,added:"2026-12-18",archived:false,upc:""}])}];
 await els.importFile.onchange({target:els.importFile});
 await new Promise(r=>setTimeout(r,10));
 ok("keep-quantities merge fills tags only",()=>{
  assert.strictEqual(items[0].subcat,"Soda");
  assert.strictEqual(items[0].qty,17);
  assert.strictEqual(items[0].price,.55)});

 // Count mode: spot-check rotation, checking off, finish summary
 items=Array.from({length:15},(_,n)=>({name:"Item "+n,cat:n<3?"Drinks":"Pantry",
  qty:n+1,price:1,added:"2026-12-01",archived:false,
  lastCounted:n<5?"2026-12-01":undefined}));
 items.push({name:"Gone",cat:"Pantry",qty:0,price:1,added:"2026-12-01",archived:true});
 await startCount("spot");
 ok("spot-check picks 12 longest-uncounted active items",()=>{
  assert.strictEqual(countSession.ids.length,12);
  const names=countRows().todo.map(r=>r.x.name);
  assert.ok(names.includes("Item 14")&&!names.includes("Item 4"));
  assert.ok(!names.includes("Gone"))});
 const first=countRows().todo[0].x;markChecked(first);save();
 ok("checking off persists and stamps lastCounted",()=>{
  assert.strictEqual(countRows().done.length,1);
  assert.ok(first.lastCounted);
  assert.strictEqual(JSON.parse(lsData[COUNT_KEY]).done.length,1);
  assert.ok(els.countSummary.textContent.includes("1 of 12 checked"))});
 const second=countRows().todo[0].x;second.qty=0;second.archived=true;
 markChecked(second);save();
 uncheck(first);render();
 ok("undo returns an item to the to-do list",()=>{
  assert.strictEqual(countRows().done.length,1);
  assert.ok(countRows().todo.some(r=>r.x===first))});
 markChecked(first);save();
 const finP=finishCount();
 ok("finishing with unchecked items asks with clear labels",()=>{
  assert.strictEqual(els.msgYes.textContent,"Finish anyway");
  assert.strictEqual(els.msgNo.textContent,"Keep counting")});
 els.msgYes.onclick();await finP;
 ok("finish summarizes changes and clears the session",()=>{
  assert.strictEqual(countSession,null);
  assert.strictEqual(lsData[COUNT_KEY],undefined);
  const msg=els.msgText.textContent;
  assert.strictEqual(els.msgModal.style.display,"flex");
  assert.ok(msg.includes("2 checked")&&msg.includes("1 changed"));
  assert.ok(msg.includes(second.name)&&msg.includes("(archived)"))});
 await startCount("full");
 ok("full count covers every active item in category order",()=>{
  assert.strictEqual(countSession.ids.length,14);
  assert.strictEqual(countRows().todo[0].x.cat,"Drinks")});
 countSession=null;saveCount();render();


 // Assets: toggle add, exclusion from inventory/count/stats, move, verify
 items=[{name:"Pasta",cat:"Pantry",qty:2,price:1.25,added:"2026-12-18",archived:false}];
 setAddMode("asset");
 ok("asset toggle swaps the form fields",()=>{
  assert.strictEqual(els.assetFields.style.display,"block");
  assert.strictEqual(els.consumableFields.style.display,"none");
  assert.strictEqual(els.addBtn.textContent,"Add to Assets")});
 els.newName.value="Christmas tree";els.newCat.value="Household";
 els.newLoc.value="Garage";els.newAssetPrice.value="13.51";els.newAssetQty.value="1";
 els.newCondition.value="Good";els.newSerial.value="";els.newWarranty.value="";
 els.addBtn.onclick();
 ok("adding in asset mode flags the item as an asset",()=>{
  const tree=items.find(x=>x.name==="Christmas tree");
  assert.strictEqual(tree.asset,true);
  assert.strictEqual(tree.price,13.51);
  assert.strictEqual(tree.condition,"Good");
  assert.ok(tree.lastVerified)});
 render();
 ok("assets stay out of the inventory list and consumable stats",()=>{
  assert.ok(!els.list.children.some(c=>c.innerHTML.includes("Christmas tree")));
  assert.ok(els.invSummary.textContent.startsWith("1 items"));
  assert.ok(els.statsBox.innerHTML.includes("$2.50"));
  assert.ok(!els.statsBox.innerHTML.includes("13.51"));
  assert.ok(els.assetList.children.some(c=>c.innerHTML.includes("Christmas tree")));
  assert.ok(els.assetSummary.textContent.includes("1 assets"))});
 await startCount("full");
 ok("assets stay out of the full count",()=>{
  assert.strictEqual(countSession.ids.length,1);
  assert.strictEqual(countRows().todo[0].x.name,"Pasta")});
 countSession=null;saveCount();
 const treeIdx=items.findIndex(x=>x.name==="Christmas tree");
 items[treeIdx].lastVerified="2025-01-01";render();
 ok("asset not verified in a year is due for the annual check",()=>{
  assert.ok(els.assetList.children.some(c=>c.innerHTML.includes("annual check due")));
  assert.ok(els.assetSummary.textContent.includes("1 due"))});
 items[treeIdx].lastVerified=today();save();
 ok("verifying stamps today and clears the due badge",()=>{
  assert.strictEqual(items[treeIdx].lastVerified,today());
  assert.ok(!els.assetList.children.some(c=>c.innerHTML.includes("annual check due")))});
 // Move an existing consumable to Assets and back through the edit screen
 const pastaIdx=items.findIndex(x=>x.name==="Pasta");openEdit(pastaIdx);
 assert.strictEqual(els.editMove.textContent,"Move to Assets");
 els.editMove.onclick();
 ok("move button swaps the edit form to asset fields",()=>{
  assert.strictEqual(els.editAssetFields.style.display,"block");
  assert.strictEqual(els.editConsumableFields.style.display,"none");
  assert.strictEqual(els.editMove.textContent,"Move to Consumables")});
 els.editSave.onclick();
 ok("saving after Move to Assets flags the item",()=>{
  assert.strictEqual(items[pastaIdx].asset,true);
  assert.ok(!els.list.children.some(c=>c.innerHTML.includes("Pasta")))});
 openEdit(pastaIdx);els.editMove.onclick();els.editSave.onclick();
 ok("moving back to consumables restores it to inventory",()=>{
  assert.strictEqual(items[pastaIdx].asset,false);
  assert.ok(els.list.children.some(c=>c.innerHTML.includes("Pasta")))});
 ok("backup JSON round-trips asset items",()=>{
  const parsed=JSON.parse(backupText());
  const tree=parsed.find(x=>x.name==="Christmas tree");
  assert.strictEqual(tree.asset,true);
  assert.strictEqual(tree.price,13.51)});
 setAddMode("consumable");

 // Delete and reset confirmations use the in-app dialog with clear labels
 openEdit(items.findIndex(x=>x.name==="Pasta"));
 const delP=els.editDelete.onclick();
 ok("delete asks in-app with clear labels",()=>{
  assert.strictEqual(els.msgTitle.textContent,"Delete item?");
  assert.strictEqual(els.msgYes.textContent,"Delete item");
  assert.strictEqual(els.msgNo.textContent,"Keep item")});
 els.msgNo.onclick();await delP;
 ok("keeping the item leaves it in place",()=>
  assert.ok(items.some(x=>x.name==="Pasta")));
 const resetP=els.resetBtn.onclick();
 ok("reset asks in-app with clear labels",()=>{
  assert.strictEqual(els.msgTitle.textContent,"Reset inventory?");
  assert.strictEqual(els.msgYes.textContent,"Reset inventory");
  assert.strictEqual(els.msgNo.textContent,"Keep my inventory")});
 els.msgNo.onclick();await resetP;
 ok("keeping inventory leaves items untouched",()=>
  assert.ok(items.some(x=>x.name==="Pasta")));

 // Purchase ledger: spend survives consumption, archiving, and restore
 items=[{name:"Soda",cat:"Drinks",subcat:"Soda",qty:12,price:.5,added:today(),archived:false,upc:""}];
 save();
 ok("existing items seed a purchase from quantity and price",()=>{
  assert.strictEqual(spentOf(items[0]),6);
  assert.ok(els.statsBox.innerHTML.includes("$6.00"))});
 items[0].qty=0;items[0].archived=true;save();
 ok("consuming and archiving does not erase spend",()=>{
  assert.strictEqual(spentOf(items[0]),6);
  assert.ok(els.statsBox.innerHTML.includes("Total tracked spend"));
  assert.ok(els.statsBox.innerHTML.includes("$6.00"))});
 els.upc.value="";els.newName.value="Soda";els.newCat.value="Drinks";
 els.newSubcat.value="Soda";els.newQty.value="12";els.newPackSize.value="12";
 els.newPackPrice.value="7.20";els.newPriceEach.value="0.60";
 const sodaP=els.addBtn.onclick();els.msgYes.onclick();await sodaP;
 ok("restoring appends a purchase instead of overwriting spend",()=>{
  assert.strictEqual(items.length,1);
  assert.strictEqual(items[0].archived,false);
  assert.strictEqual(items[0].purchases.length,2);
  assert.ok(Math.abs(spentOf(items[0])-13.2)<0.001)});
 // Re-importing the same backup must not double-count purchases
 els.importMerge.checked=true;els.importKeep.checked=true;
 els.importFile.files=[{text:async()=>JSON.stringify(items)}];
 await els.importFile.onchange({target:els.importFile});
 await new Promise(r=>setTimeout(r,10));
 ok("merge import does not double-count purchase history",()=>{
  assert.strictEqual(items[0].purchases.length,2);
  assert.ok(Math.abs(spentOf(items[0])-13.2)<0.001)});

 // Purchase history visible in edit screen; prefill respects typed fields
 items=[{name:"Pepsi",cat:"Drinks",subcat:"Soda",qty:7,price:.7,packSize:1,packPrice:.7,
  added:today(),archived:false,upc:"012000018770",
  purchases:[{date:today(),qty:1,price:.5,cat:"Drinks",subcat:"Soda"},
   {date:today(),qty:1,price:.5,cat:"Drinks",subcat:"Soda"},
   {date:today(),qty:5,price:.7,cat:"Drinks",subcat:"Soda"}]}];
 save();openEdit(0);
 ok("edit screen shows purchase history and total spent",()=>{
  assert.ok(els.editHistory.innerHTML.includes("Purchase history"));
  assert.ok(els.editHistory.innerHTML.includes("$4.50 spent"));
  assert.ok(els.editHistory.innerHTML.includes("5 × $0.70 = $3.50"))});
 addTouched.clear();addTouched.add("newPackPrice");addTouched.add("newPriceEach");
 els.newPackPrice.value="0.52";els.newPriceEach.value="0.52";
 prefillFromItem(items[0]);
 ok("prefill does not overwrite prices the user already typed",()=>{
  assert.strictEqual(els.newPackPrice.value,"0.52");
  assert.strictEqual(els.newPriceEach.value,"0.52");
  assert.strictEqual(els.newName.value,"Pepsi")});
 addTouched.clear();

 // Count scanning and manual add routing
 items=[{name:"Eggs",cat:"Meal ingredient",subcat:"Dairy & eggs",qty:12,price:.3,
   added:today(),archived:false,upc:"012345678905"},
  {name:"Oats (pantry container)",cat:"Pantry",qty:.5,price:4,
   added:today(),archived:false,upc:""}];
 save();await startCount("full");
 await countLookup("012345678905");
 ok("count scan of known item opens quantity dialog",()=>{
  assert.strictEqual(qtyTarget.name,"Eggs");
  assert.strictEqual(els.qtyModal.style.display,"flex")});
 els.qtyInput.value="18";els.qtySave.onclick();
 ok("saving scanned quantity sets absolute amount and completes it",()=>{
  assert.strictEqual(items[0].qty,18);
  assert.ok(countRows().done.some(r=>r.x.name==="Eggs"))});
 els.countSearch.value="oats";els.countSearch.oninput();
 ok("manual search finds container items without UPCs",()=>{
  assert.ok(els.countFindResults.innerHTML.includes("Oats (pantry container)"));
  assert.ok(els.countFindResults.innerHTML.includes("as a new item"))});
 await countLookup("999999999999");
 ok("unknown barcode detours to Add and flags pending count add",()=>{
  assert.strictEqual(pendingCountAdd,true);
  assert.strictEqual(els["tab-add"].style.display,"block")});
 els.newName.value="Flour (pantry container)";els.newCat.value="Pantry";
 els.newQty.value="0.7";els.newPackSize.value="1";
 els.newPackPrice.value="5";els.newPriceEach.value="5";els.upc.value="999999999999";
 await els.addBtn.onclick();
 ok("new item added mid-count joins session complete and returns to Count",()=>{
  const flour=items.find(x=>x.name.startsWith("Flour"));
  assert.ok(flour);assert.strictEqual(flour.qty,.7);
  assert.ok(countRows().done.some(r=>r.x===flour));
  assert.strictEqual(pendingCountAdd,false);
  assert.strictEqual(els["tab-count"].style.display,"block")});
 countSession=null;saveCount();render();

 // Share and copy backup
 await els.shareJson.onclick();
 ok("share backup produces a dated JSON file",()=>{
  assert.ok(shared&&shared.files[0].name.startsWith("shelf-life-"));
  assert.ok(shared.files[0].name.endsWith(".json"))});
 await els.copyJson.onclick();
 ok("copy backup copies parseable JSON",()=>
  assert.strictEqual(JSON.parse(copied).length,items.length));

 console.log("\\n"+passed+" tests passed");
})().catch(e=>{console.error(e);process.exit(1)});
`;

globalThis.__assert = assert;
vm.runInThisContext(stub + script + tests, { filename: "shelf-life-tests.js" });
