// Fuel & Train — plan and food data. Edit here; the app and the calendar reminders read from this file.
// Food values: per 100 g when unit is "g", otherwise per one serving. src "label" = from your packaging.
const FOODS=[
 ["prozero-lemon","Danone PRO Zero lemon","serving","200 g tub",111,20,7,0.3,0,"label"],
 ["go-coconut","Yoplait GO coconut 0.4%","serving","200 g tub",114,20,7.5,0.8,0,"label"],
 ["go-original","Yoplait GO original","serving","200 g tub",163,23.4,8.5,3.6,0,"label"],
 ["danone-greek","Danone Greek 6.5%","serving","130 g tub",132,7.2,5,8.5,0,"label"],
 ["cottage-5","Tnuva cottage cheese 5%","g","",95,11,1.6,5,0,"label"],
 ["gouda","GAD Gouda 30% slice","serving","20 g slice",72,4.6,0,6,0,"label"],
 ["cracker","Crunch Fit quinoa cracker","serving","cracker",17,0.7,2.8,0.4,0.4,"label"],
 ["granola","Vitalia fruit granola","g","",396,9,66,10,6,"label"],
 ["isopure","Isopure Zero Carb whey","serving","scoop",110,25,0,0.5,0,"label"],
 ["rio-mare","Rio Mare tuna in olive oil (drained)","serving","small can",125,14,0,7.7,0,"est"],
 ["egg","Egg, large","serving","egg",72,6.3,0.4,4.8,0,"label"],
 ["chicken-thigh","Chicken thigh, skinless, raw","g","",121,19.7,0,4.7,0,"est"],
 ["chicken-breast","Chicken breast, raw","g","",110,23,0,1.5,0,"est"],
 ["rotisserie","Rotisserie chicken, skin off","g","",190,29,0,7.7,0,"est"],
 ["salmon","Salmon fillet, raw","g","",208,20,0,13,0,"est"],
 ["sea-bream","Sea bream (denis), raw fillet","g","",121,20,0,4.5,0,"est"],
 ["beef-lean","Lean ground beef 10%, raw","g","",176,20,0,10,0,"est"],
 ["turkey-pastrami","Turkey pastrami","g","",105,18,2.5,2.5,0,"est"],
 ["feta-20","GAD feta 20%","g","",245,15,1,20,0,"est"],
 ["grana","Grana Padano","g","",398,33,0,29,0,"est"],
 ["milk-lf","Lactose-free milk 1% (ml)","g","",42,3.3,4.8,1,0,"est"],
 ["potato","Potato, raw","g","",77,2,17,0.1,2.2,"est"],
 ["sweet-potato","Sweet potato, raw","g","",86,1.6,20,0.1,3,"est"],
 ["basmati-dry","Basmati rice, dry","g","",350,8,77,1,1.5,"est"],
 ["basmati-cooked","Basmati rice, cooked","g","",130,2.7,28,0.3,0.4,"est"],
 ["bulgur-dry","Bulgur, dry","g","",342,12.3,76,1.3,12.5,"est"],
 ["pasta-dry","Pasta, dry","g","",357,12.5,71,1.5,3,"est"],
 ["oats","Oats","g","",379,13,67,6.5,10,"est"],
 ["red-lentils","Red lentils, dry","g","",358,24,63,2,11,"est"],
 ["chickpeas","Chickpeas, canned, drained","g","",139,7,22.5,2.5,6.4,"est"],
 ["edamame","Edamame, shelled, frozen","g","",121,12,9,5,5,"est"],
 ["pita","Pita (about 80 g)","serving","pita",220,7.5,44,1,2,"est"],
 ["barilla-basilico","Barilla Basilico sauce","g","",50,1.5,7,1.5,1.5,"est"],
 ["crushed-tomato","Crushed tomatoes, canned","g","",32,1.6,5.5,0.3,1.9,"est"],
 ["banana","Banana, medium","serving","banana",105,1.3,27,0.4,3.1,"est"],
 ["blueberries","Blueberries","g","",57,0.7,14.5,0.3,2.4,"est"],
 ["strawberries","Strawberries","g","",32,0.7,7.7,0.3,2,"est"],
 ["blackberries","Blackberries","g","",43,1.4,9.6,0.5,5.3,"est"],
 ["mango","Mango","g","",60,0.8,15,0.4,1.6,"est"],
 ["pineapple","Pineapple","g","",50,0.5,13,0.1,1.4,"est"],
 ["green-apple","Green apple, medium","serving","apple",95,0.5,25,0.3,4.4,"est"],
 ["date","Medjool date","serving","date",66,0.4,18,0,1.6,"est"],
 ["cherry-tomato","Cherry tomatoes","g","",18,0.9,3.9,0.2,1.2,"est"],
 ["cucumber","Cucumber","g","",15,0.7,3.6,0.1,0.5,"est"],
 ["red-pepper","Red bell pepper","g","",31,1,6,0.3,2.1,"est"],
 ["red-onion","Red onion","g","",40,1.1,9.3,0.1,1.7,"est"],
 ["carrot","Carrot","g","",41,0.9,9.6,0.2,2.8,"est"],
 ["broccoli","Broccoli","g","",34,2.8,7,0.4,2.6,"est"],
 ["zucchini","Zucchini","g","",17,1.2,3.1,0.3,1,"est"],
 ["spinach","Spinach","g","",23,2.9,3.6,0.4,2.2,"est"],
 ["romaine","Romaine lettuce","g","",17,1.2,3.3,0.3,2.1,"est"],
 ["avocado","Avocado","g","",160,2,8.5,14.7,6.7,"est"],
 ["olive-oil","Olive oil","serving","tbsp",119,0,0,13.5,0,"est"],
 ["tahini","Tahini (raw paste)","serving","tbsp",89,2.6,3.2,8,1.4,"est"],
 ["peanut-butter","Peanut butter","serving","tbsp",94,4,3.2,8,1,"est"],
 ["honey","Honey","serving","tsp",21,0,5.7,0,0,"est"],
 ["chia","Chia seeds","g","",486,16.5,42,31,34,"est"],
 ["almonds","Almonds","g","",579,21,22,50,12.5,"est"],
 ["cashews","Cashews","g","",553,18,30,44,3.3,"est"],
 ["pistachios","Pistachios","g","",562,20,28,45,10,"est"],
 ["butter","Butter","serving","tbsp",102,0.1,0,11.5,0,"est"],
 ["wafer","Elite hazelnut chocolate wafer","serving","wafer",62,0.8,7,3.5,0.3,"est"],
 ["cappuccino","Cappuccino, lactose-free milk","serving","cup",90,5,7,3.5,0,"est"],
 ["coke-zero","Coke Zero","serving","can",1,0,0,0,0,"label"],
 ["sriracha","Sriracha","serving","tsp",5,0.1,1,0,0,"est"]
].map(([id,name,unit,serving,kcal,p,c,f,fib,src])=>({id,name,unit,serving,kcal,p,c,f,fib,src}));

// Recipes: one portion, built from FOODS so their macros are exact sums. `est` = restaurant estimate.
const R={
 bowl:{n:"Protein bowl",it:[["go-original",1],["banana",1],["blueberries",60],["strawberries",40],["granola",40],["chia",10],["honey",1]]},
 eggs3:{n:"Eggs plate",it:[["egg",3],["gouda",1],["cracker",4],["turkey-pastrami",30],["cherry-tomato",100],["cucumber",100]]},
 eggs2:{n:"Light eggs plate",it:[["egg",2],["cottage-5",125],["cherry-tomato",100],["cracker",2],["olive-oil",0.3]]},
 oats:{n:"Protein oats",it:[["oats",50],["milk-lf",200],["isopure",1],["blueberries",80],["peanut-butter",1]]},
 cottageLunch:{n:"Cottage & turkey plate",it:[["cottage-5",250],["cherry-tomato",120],["cucumber",100],["cracker",4],["turkey-pastrami",60]]},
 tray1:{n:"Roast chicken thigh bowl (batch, 1 of 3)",batch:3,it:[["chicken-thigh",300],["potato",150],["sweet-potato",100],["red-pepper",75],["carrot",50],["red-onion",40],["bulgur-dry",50],["olive-oil",1],["tahini",1],["sriracha",1]],how:"Whole tray (3 portions: Sunday dinner, Monday and Tuesday lunch): 900 g thighs, 450 g potatoes, 300 g sweet potato, 1½ peppers, 2 carrots, 1 large red onion, 3 tbsp olive oil, cumin, coriander, garlic, oregano, paprika, lemon. 220°C for 40 min. Turmeric bulgur: 150 g dry. Split in 3."},
 tray2:{n:"Lemon-cumin chicken breast tray (batch, 1 of 3)",batch:3,it:[["chicken-breast",225],["chickpeas",60],["zucchini",100],["sweet-potato",100],["red-onion",40],["basmati-dry",75],["olive-oil",1],["tahini",1]],how:"Whole tray (3 portions: Sunday dinner, Monday and Tuesday lunch): 675 g breast, ¾ can chickpeas (180 g drained), 1½ zucchini, 300 g sweet potato, 1 large red onion, 3 tbsp olive oil, lemon, cumin, garlic. 210°C for 25 min. 225 g dry basmati. Split in 3."},
 shak1:{n:"Shakshuka with feta and pita",it:[["egg",3],["red-pepper",80],["red-onion",50],["cherry-tomato",200],["olive-oil",0.5],["feta-20",40],["pita",1],["cucumber",100]],how:"Soften onion and pepper in oil 6 min, add tomatoes, cumin, paprika, chili 8 min, crack eggs in, lid on 6 min."},
 shak2:{n:"Spinach & feta shakshuka",it:[["egg",3],["spinach",80],["red-pepper",60],["cherry-tomato",200],["olive-oil",0.5],["feta-20",30],["pita",1],["cucumber",100]]},
 tonno:{n:"Pasta al tonno",it:[["pasta-dry",110],["rio-mare",1],["barilla-basilico",200],["cherry-tomato",100],["spinach",30],["cucumber",150]]},
 ragu:{n:"Beef & red lentil ragù",it:[["beef-lean",150],["red-lentils",40],["crushed-tomato",200],["pasta-dry",90],["olive-oil",0.5]],how:"Brown beef 5 min, add lentils, tomatoes, 150 ml water, oregano; simmer 20 min."},
 tunaSalad:{n:"Tuna & chickpea salad",it:[["rio-mare",1],["chickpeas",120],["romaine",80],["cucumber",100],["cherry-tomato",100],["olive-oil",1],["pita",1]]},
 salmon:{n:"Oven salmon, potatoes & broccoli",it:[["salmon",200],["potato",200],["broccoli",150],["olive-oil",1]],how:"Potatoes 220°C 25 min, then add salmon and broccoli at 200°C for 12–14 min. Lemon, oregano."},
 bream:{n:"Sea bream, bulgur & Israeli salad",it:[["sea-bream",220],["bulgur-dry",80],["cucumber",100],["cherry-tomato",100],["olive-oil",1]],how:"Whole fish 220°C for 20 min with lemon and garlic."},
 rotiLunch:{n:"Rotisserie chicken & Israeli salad",it:[["rotisserie",200],["cucumber",100],["cherry-tomato",100],["pita",1],["tahini",1]]},
 rotiRice:{n:"Rotisserie chicken & rice",it:[["rotisserie",200],["basmati-cooked",150],["tahini",1],["sriracha",1]]},
 skewers:{n:"Chicken thigh skewers, salad & bulgur",it:[["chicken-thigh",250],["cucumber",100],["cherry-tomato",100],["red-onion",30],["bulgur-dry",80],["olive-oil",1],["pita",0.5]]},
 omelette:{n:"Big omelette night",it:[["egg",4],["feta-20",30],["spinach",60],["red-pepper",60],["cottage-5",125],["cracker",4],["sweet-potato",200]],how:"Cook in a non-stick pan with oil spray."},
 cocoBanana:{n:"GO coconut + banana",it:[["go-coconut",1],["banana",1]]},
 wheyMilk:{n:"Isopure + milk",it:[["isopure",1],["milk-lf",250]]},
 wheyMilkBanana:{n:"Banana + Isopure with milk",it:[["isopure",1],["milk-lf",250],["banana",1]]},
 wheyWater:{n:"Isopure with water",it:[["isopure",1]]},
 wheyBanana:{n:"Banana + Isopure with water",it:[["isopure",1],["banana",1]]},
 prozero:{n:"PRO Zero lemon",it:[["prozero-lemon",1]]},
 prozeroBanana:{n:"PRO Zero lemon + banana",it:[["prozero-lemon",1],["banana",1]]},
 goOriginal:{n:"GO original yogurt",it:[["go-original",1]]},
 cottageHalf:{n:"Half cottage + tomatoes",it:[["cottage-5",125],["cherry-tomato",80]]},
 crackerSnack:{n:"Crackers, turkey & Gouda",it:[["cracker",2],["turkey-pastrami",30],["gouda",1]]},
 nuts:{n:"Almonds",it:[["almonds",25]]},
 edamame:{n:"Edamame with chili",it:[["edamame",150]]},
 cocoStraw:{n:"GO coconut + strawberries",it:[["go-coconut",1],["strawberries",150]]},
 apple:{n:"Green apple",it:[["green-apple",1]]},
 preSession:{n:"Banana + 2 dates",it:[["banana",1],["date",2]]},
 datesNuts:{n:"2 dates + almonds",it:[["date",2],["almonds",20]]},
 outGrill:{n:"Dinner out: grill or fish place",est:{kcal:900,p:50,c:60,f:45,fib:8},how:"Skewers or grilled fish, salad, tahini; pick one carb; one drink."},
 outFriday:{n:"Friday dinner, family or out",est:{kcal:900,p:45,c:75,f:40,fib:8},how:"Protein first, one carb portion, salad, easy on dessert."},
 outBrunch:{n:"Brunch out: shakshuka or omelette",est:{kcal:850,p:40,c:65,f:45,fib:7},how:"Salad and one bread; cappuccino."}
};

const TYPES={rec:["Recovery",2400],train:["Training",2800],very:["Very active",3400]};
const PROG={
 A:{n:"Workout A · Upper body",time:"45–60 min",ex:[["Incline DB chest press",20,4,12],["Lat pulldown",50,3,10],["Seated cable row",32.5,3,12],["Chest fly machine",30,3,12],["Rope triceps pushdown",20,3,9],["DB biceps curl",10,3,10]],extra:"Passive dead hang 30 s",note:"Rest 2–3 min on compounds, 60–90 s on isolation. Confirm full 3×12 on row and fly. Pushdown: reach 3×12 before adding weight. Chest press stays at 20 kg."},
 B:{n:"Workout B · Shoulders & legs",time:"35–45 min",ex:[["Seated leg curl",20,3,13],["Leg extension",20,3,12],["Glute bridge",0,3,12],["DB lateral raise",6,3,12],["DB rear delt fly",5,3,12]],note:"Aim for 3×15 with clean form before increasing. Glute bridge: 2 s squeeze. Legs stay conservative (calf, padel)."},
 C:{n:"Abs (Workout C)",time:"15 min",note:"15 rounds of 45 s on / 15 s off: leg raises, reverse crunches, flutter and scissor kicks, leg circles, cross crunches, bicycles, toe taps, side planks, crunches, sit-ups, toe touches, planks."},
 walk:{n:"Walk",note:"Aim for 9–10k steps across the day."},
 incline:{n:"Incline walk",time:"25 min",note:"5 min flat warm-up, then 10–12% at 5.0–5.5 km/h. Stop if the calf tightens."},
 yoga:{n:"Home yoga",time:"30 min",note:"Sun salutations, hip openers, hamstrings, calf and thoracic stretches, child's pose."},
 padel:{n:"Padel",note:"Every Monday at 21:00. Warm up the calves properly and bring electrolytes. Extra games: add them in Train."}
};

// Index 0 = Sunday. acts: [kind, minutes, label override]. meals: [slot, recipe | [week1, week2]]
const DAYS=[
 {d:"Sunday",type:"Recovery + shop + batch cook",t:"rec",acts:[["yoga",30],["walk",45,"Easy walk to the Shuk"]],shop:true,
  meals:[["Breakfast","bowl"],["Lunch","cottageLunch"],["Snacks","wheyBanana"],["Dinner",["tray1","tray2"]],["Snacks","apple"],["Snacks","nuts"]],prep:"Cook the batch tray tonight; box 2 portions for Monday and Tuesday lunch. Boil 4 eggs. Padel tomorrow at 21:00: put electrolytes in the bag."},
 {d:"Monday",type:"Abs or a walk + Padel 21:00",t:"train",acts:[["C",15,"Abs or a walk"],["padel",90,"Padel 21:00"],["walk",30,"Walk (optional)"]],
  meals:[["Breakfast","eggs3"],["Lunch",["tray1","tray2"]],["Snacks","cocoBanana"],["Snacks","preSession"],["Dinner",["shak1","shak2"]],["Snacks","prozero"],["Snacks","apple"]],prep:"Pack the gym bag; yogurt in the fridge for tomorrow."},
 {d:"Tuesday",type:"Workout B + Incline walk",t:"train",acts:[["B",40],["incline",25]],
  meals:[["Breakfast","oats"],["Lunch",["tray1","tray2"]],["Snacks","crackerSnack"],["Snacks","datesNuts"],["Dinner",["tonno","ragu"]],["Snacks","cottageHalf"]],prep:"Write tomorrow's Shuk list from the fridge."},
 {d:"Wednesday",type:"Workout A + Shuk top-up",t:"train",acts:[["A",55],["walk",40]],shop:true,
  meals:[["Breakfast","bowl"],["Lunch","tunaSalad"],["Snacks","wheyMilkBanana"],["Snacks","datesNuts"],["Dinner",["salmon","bream"]],["Snacks","goOriginal"]],prep:"Rotisserie chicken covers Thursday and Friday lunch."},
 {d:"Thursday",type:"Active recovery + dinner out",t:"rec",acts:[["yoga",30],["C",15],["walk",60]],
  meals:[["Breakfast","eggs2"],["Lunch","rotiLunch"],["Snacks","cocoStraw"],["Snacks","apple"],["Dinner","outGrill"],["Snacks","edamame"]],prep:"Pack the gym bag for Workout A tomorrow."},
 {d:"Friday",type:"Workout A",t:"train",acts:[["A",55],["walk",30]],
  meals:[["Breakfast","bowl"],["Lunch","rotiRice"],["Snacks","preSession"],["Snacks","wheyMilkBanana"],["Dinner","outFriday"]],prep:"Saturday is brunch out: protein first, one bread."},
 {d:"Saturday",type:"Workout B + Abs + Incline",t:"train",acts:[["B",40],["C",15],["incline",20,"Incline walk (optional) 10% at 5 km/h"]],
  meals:[["Breakfast","outBrunch"],["Snacks","prozeroBanana"],["Snacks","edamame"],["Snacks","preSession"],["Dinner",["skewers","omelette"]],["Snacks","wheyMilkBanana"],["Snacks","cottageHalf"]],prep:"Check the fridge and finish tomorrow's Shuk and AM:PM lists."}
];

// Shopping: the list is built from the meals you actually plan (edits, padel and added meals included).
// SHOP holds only the extras that aren't in any recipe. Store: where each food is bought; pantry = check you have it.
const SHOP={
 0:{shuk:["Lemons ×5","Green chilies ×3","Garlic and fresh herbs as needed"],ampm:["Coke Zero, mineral water"]},
 3:{shuk:["Lemons ×2","Parsley 1 bunch"],ampm:[]}
};
const STORE={shuk:["chicken-thigh","chicken-breast","rotisserie","salmon","sea-bream","beef-lean","potato","sweet-potato","banana","blueberries","strawberries","blackberries","mango","pineapple","green-apple","date","cherry-tomato","cucumber","red-pepper","red-onion","carrot","broccoli","zucchini","spinach","romaine","avocado","almonds","cashews","pistachios"],
 pantry:["olive-oil","tahini","peanut-butter","honey","chia","sriracha","oats","granola","basmati-dry","bulgur-dry","pasta-dry","red-lentils","butter","isopure","basmati-cooked"]};
// How foods are sold: grams per piece/pack, for turning grams into "×3".
const PACK={cucumber:[120,""],"red-pepper":[150,""],"red-onion":[150,""],carrot:[70,""],zucchini:[200,""],broccoli:[350,""],romaine:[300,""],avocado:[170,""],spinach:[200,"200 g bag"],
 "milk-lf":[1000,"1 L"],"cottage-5":[250,"250 g tub"],chickpeas:[260,"can"],"crushed-tomato":[400,"400 g can"],"barilla-basilico":[400,"400 g jar"],"turkey-pastrami":[200,"200 g pack"],"feta-20":[250,"250 g pack"],edamame:[400,"400 g bag"],blueberries:[125,"125 g box"],strawberries:[250,"250 g box"],blackberries:[125,"125 g box"],rotisserie:[650,"whole chicken"],"sea-bream":[220,"whole fish, about 450 g"]};

const ANCHOR=[2026,10,29]; // Sunday 29 Nov 2026 starts Week 1
function weekOf(dt){const a=new Date(ANCHOR[0],ANCHOR[1],ANCHOR[2]);const d=new Date(dt.getFullYear(),dt.getMonth(),dt.getDate());const n=Math.floor(Math.round((d-a)/864e5)/7);return((n%2)+2)%2}
const FOOD_BY_ID=Object.fromEntries(FOODS.map(f=>[f.id,f]));
function macrosOf(f,q){const m=q/(f.unit==="g"?100:1);return{kcal:f.kcal*m,p:f.p*m,c:f.c*m,f:f.f*m,fib:(f.fib||0)*m}}
function recipeMacros(r,foods){const by=foods||FOOD_BY_ID;if(r.est)return{...r.est};return r.it.reduce((a,[id,q])=>{const f=by[id];if(!f)return a;const m=macrosOf(f,q);for(const k in a)a[k]+=m[k];return a},{kcal:0,p:0,c:0,f:0,fib:0})}
function qtyText(f,q){return f.unit==="g"?(f.id==="milk-lf"?q+" ml":q+" g"):(q+" × "+(f.serving||"serving"))}
function planFor(dt){const P=DAYS[dt.getDay()],w=weekOf(dt);return{...P,week:w,meals:P.meals.map(([slot,r])=>{const key=Array.isArray(r)?r[w]:r;return{slot,key,r:R[key]}})}}
if(typeof module!=="undefined")module.exports={FOODS,R,TYPES,PROG,DAYS,SHOP,STORE,PACK,weekOf,recipeMacros,qtyText,planFor,FOOD_BY_ID,macrosOf};
