// Engine data. Units are metres. x runs front to back, with x = 0 at the first fan blade.
// core:   [x, inner radius, outer radius] of the channel the core air follows
// bypass: the same for the air that goes round the outside
// Fan sizes, stage counts and speeds are published figures; channel shapes in between are drawn to match cutaway proportions.
window.ENGINES = [
{
  id:'jt8d', name:'JT8D', type:'Low bypass', full:'Pratt & Whitney JT8D-17', year:'1963 on', flies:'Boeing 727, early 737, DC-9',
  R:.514, hub:.19, bpr:.96, opr:18.5, thrust:16000, fpr:2.16, t4:1370,
  rpm:{lp:8800, hp:12250}, dir:{lp:1, hp:1},
  blurb:'The engine that made short-haul jets ordinary. Only about half the air goes round the core, so it moves a small stream very fast. That is noisy and thirsty, and it is the starting point for everything after it.',
  odd:'It burns fuel in nine separate cans, and its fan air travels in a duct along the whole engine before leaving through the same nozzle as the exhaust.',
  shaft:{lp:.045, hp:.085},
  fan:{stages:[[0,.19,.514,27,.075],[.24,.235,.505,40,.055]], snub:true, noseX:-.24},
  core:[[.42,.25,.385],[.5,.25,.38],[.95,.275,.36],[1.1,.2,.32],[1.65,.24,.287],[1.75,.2,.385],[2.2,.23,.365],[2.28,.245,.35],[2.38,.24,.36],[2.72,.22,.435],[2.95,.16,.45]],
  bypass:[[.42,.405,.515],[1,.42,.525],[1.8,.44,.54],[2.95,.47,.545]],
  mix:[3.4,0,.41],
  comp:[['lpc','lp',.5,.95,4],['hpc','hp',1.1,1.65,7]], turb:[['hpt','hp',2.27,2.37,1],['lpt','lp',2.4,2.74,3]],
  burn:[1.7,2.22], cans:9, gearbox:[1.1,.55,.8]
},
{
  id:'f100', name:'F100', type:'Afterburning', full:'Pratt & Whitney F100-PW-229', year:'1974; this version 1991', flies:'F-15 Eagle, F-16 Fighting Falcon',
  R:.442, hub:.15, bpr:.36, opr:32, thrust:17800, thrustAB:29100, fpr:3.3, t4:1750,
  rpm:{lp:10000, hp:14000}, dir:{lp:1, hp:1}, rpmGuess:true,
  blurb:'Built to be narrow, light and violent. Very little air goes round the core. That little is kept because it cools the tailpipe and brings fresh oxygen to the afterburner.',
  odd:'Behind the turbines is a second place to burn fuel. The nozzle is a ring of moving petals that opens when the afterburner lights.',
  shaft:{lp:.04, hp:.09},
  fan:{stages:[[0,.15,.442,38,.07],[.22,.205,.437,46,.055],[.42,.245,.43,54,.048]], snub:true, noseX:-.2},
  core:[[.6,.27,.375],[.8,.215,.36],[1.45,.27,.305],[1.52,.22,.39],[1.78,.27,.385],[1.84,.295,.38],[2.02,.3,.39],[2.08,.295,.42],[2.28,.28,.455],[2.45,.16,.46]],
  bypass:[[.6,.4,.445],[1.2,.43,.5],[1.7,.44,.525],[2.45,.49,.545]],
  mix:[3.8,0,.5], end:[4.5,0,.36],
  comp:[['hpc','hp',.8,1.45,10]], turb:[['hpt','hp',1.83,2.03,2],['lpt','lp',2.08,2.3,2]],
  burn:[1.5,1.79], nozzles:24, gearbox:[.95,.54,.7], ab:[2.5,3.8]
},
{
  id:'cfm56', name:'CFM56', type:'High bypass', full:'CFM International CFM56-7B27', year:'1996 certified', flies:'Boeing 737-600 to -900',
  R:.775, hub:.235, bpr:5.1, opr:32.7, thrust:27300, fpr:1.65, t4:1650,
  rpm:{lp:5382, hp:15183}, dir:{lp:1, hp:1},
  blurb:'The standard shape of a modern airliner engine: one big fan, two shafts, and about five parts of air going round the core for each part going through it. If you have flown on a 737 this century, you have probably sat beside one.',
  odd:'The fan and the first compressor stages share one shaft, so they must turn at the same speed. The fan wants slow and the compressor wants fast. The next two engines each fix that in a different way.',
  shaft:{lp:.05, hp:.095},
  fan:{stages:[[0,.235,.775,24,.15]], noseX:-.36},
  core:[[.3,.33,.47],[.36,.35,.47],[.62,.36,.43],[.85,.175,.315],[1.38,.25,.285],[1.45,.19,.375],[1.64,.27,.375],[1.68,.3,.375],[1.77,.31,.38],[1.84,.32,.42],[2.22,.33,.56],[2.45,.27,.52],[2.8,.17,.38]],
  bypass:[[.3,.5,.79],[.7,.55,.82],[1.3,.6,.83],[2,.66,.79]],
  comp:[['lpc','lp',.36,.62,3],['hpc','hp',.85,1.38,9]], turb:[['hpt','hp',1.67,1.78,1],['lpt','lp',1.84,2.24,4]],
  burn:[1.42,1.65], nozzles:20, gearbox:[.3,.9,1], cowl:[-.62,1.06,2.02], plug:3
},
{
  id:'trent', name:'Trent XWB', type:'Three-shaft', full:'Rolls-Royce Trent XWB-84', year:'2014 in service', flies:'Airbus A350-900',
  R:1.5, hub:.37, bpr:9.6, opr:50, thrust:84200, fpr:1.5, t4:1900,
  rpm:{lp:2700, ip:8200, hp:12600}, dir:{lp:1, ip:1, hp:-1},
  blurb:'Rolls-Royce splits the job across three shafts instead of two, one inside the other. The fan, the middle compressor and the high-pressure compressor each turn at a speed that suits them.',
  odd:'Its fan is three metres across and turns slowest of the set. The innermost compressor spins the opposite way to the other two.',
  shaft:{lp:.08, ip:.13, hp:.2},
  fan:{stages:[[0,.37,1.5,22,.3]], noseX:-.6},
  core:[[.65,.52,.86],[.95,.47,.8],[1.95,.5,.62],[2.25,.32,.49],[2.95,.4,.45],[3.05,.32,.58],[3.4,.44,.58],[3.46,.48,.58],[3.58,.49,.585],[3.66,.5,.62],[3.92,.52,.7],[4.05,.55,.76],[4.9,.55,1.0],[5.3,.45,.93],[5.75,.32,.72]],
  bypass:[[.65,.91,1.54],[1.6,1.05,1.6],[2.8,1.12,1.62],[4.2,1.17,1.5]],
  comp:[['ipc','ip',.95,1.95,8],['hpc','hp',2.25,2.95,6]], turb:[['hpt','hp',3.45,3.6,1],['ipt','ip',3.66,3.94,2],['lpt','lp',4.05,4.92,6]],
  burn:[3,3.42], nozzles:20, gearbox:[.6,1.7,1.6], cowl:[-1.15,2,4.25], plug:6.15
},
{
  id:'gtf', name:'PW1100G', type:'Geared fan', full:'Pratt & Whitney PW1133G-JM', year:'2016 in service', flies:'Airbus A320neo family',
  R:1.03, hub:.29, bpr:12.5, opr:45, oprGuess:true, thrust:33110, fpr:1.4, t4:1850,
  rpm:{lp:10047, hp:22300, fan:3281}, dir:{lp:-1, hp:1, fan:1}, gear:98/32,
  blurb:'Instead of adding a third shaft, Pratt & Whitney put a gearbox behind the fan. The turbine can race at 10,000 rpm while the fan ambles at a third of that.',
  odd:'A fast turbine needs fewer stages: three here against the CFM56’s four and the Trent’s six. The gear saves parts, noise and fuel, and makes an oil system that has to work very hard.',
  shaft:{lp:.045, hp:.085},
  fan:{stages:[[0,.29,1.03,20,.2]], noseX:-.45},
  core:[[.5,.4,.53],[.75,.38,.51],[1.02,.37,.45],[1.3,.175,.3],[1.85,.225,.255],[1.93,.17,.33],[2.12,.24,.33],[2.17,.255,.325],[2.35,.26,.34],[2.46,.29,.41],[2.82,.33,.55],[3.05,.27,.51],[3.4,.17,.38]],
  bypass:[[.5,.57,1.06],[1,.62,1.1],[1.8,.66,1.12],[2.55,.7,1.03]],
  comp:[['lpc','lp',.75,1.02,3],['hpc','hp',1.3,1.85,8]], turb:[['hpt','hp',2.16,2.36,2],['lpt','lp',2.46,2.84,3]],
  burn:[1.9,2.13], nozzles:18, gearbox:[1.2,.44,.9], cowl:[-.8,1.36,2.6], plug:3.65
}];

// What each part is, does and looks like. `is` = job, `see` = what to look for on the model.
window.PARTS = {
  cowl:{name:'Nacelle', is:'The smooth outer pod. Its rounded lip feeds the fan even air at any angle, and its inner wall forms the bypass duct that ends in the fan nozzle.', see:'Two skins with a gap between them. That gap holds pipes, wiring and accessories. The inner sleeve is the core cowl, the other wall of the bypass duct.'},
  duct:{name:'Bypass duct', is:'A long sleeve that carries fan air past the core. There is no separate fan nozzle: this air rejoins the hot exhaust at the back.', see:'How thin the ring of air is compared with the big-fan engines.'},
  fan:{name:'Fan', is:'Pulls in all the air the engine uses. On a high-bypass engine most of the thrust comes straight from here: the fan is a shrouded propeller.', see:'The blades twist from root to tip. The tip travels much faster than the root, so it has to meet the air at a flatter angle. The painted spiral lets ground crew see it is turning.'},
  gear:{name:'Fan drive gear', is:'Steps the fast turbine shaft down to a slow fan. The shaft turns a small sun gear, five star gears spin in fixed positions, and they turn the outer ring, which drives the fan.', see:'32 teeth on the sun and 98 on the ring give 3.0625 to 1, the certified ratio. The tooth counts on the model were chosen to match. The ring turns the opposite way to the sun.'},
  fancase:{name:'Fan case and frame', is:'A strong hoop around the blades, built to catch one if it breaks off. The still vanes behind the fan take the swirl out of the air and carry load into the core.', see:'The splitter, the sharp ring where air divides between the core and the bypass duct.'},
  gearbox:{name:'Accessory gearbox', is:'Takes power from the high-pressure shaft through a thin radial driveshaft. It runs the fuel pump, oil pumps, hydraulic pump and generator. The starter uses the same route in reverse.', see:'The driveshaft reaching up towards the core.'},
  lpc:{name:'Low-pressure compressor', is:'Also called the booster. It gives core air its first squeeze. It rides on the low-pressure shaft with the fan.', see:'Spinning rows alternate with still rows. Rotors add speed; stators turn that speed into pressure.'},
  ipc:{name:'Intermediate compressor', is:'Eight stages on a shaft of their own, driven by a turbine of their own. This is what a three-shaft engine has that others do not.', see:'How much bigger it is than a booster. It does far more of the squeezing because it is free to turn about three times faster than the fan.'},
  hpc:{name:'High-pressure compressor', is:'Does most of the squeezing. Each stage raises pressure only a little, because air pushed uphill too hard breaks away from the blades and the engine stalls.', see:'Blades shrink towards the back. The same mass of air takes up less room as it is compressed.'},
  burner:{name:'Combustor', is:'Fuel sprays in, mixes and burns without pause. Pressure stays almost level; temperature jumps. The flame is hotter than the melting point of the metal around it, so a film of cooler air is bled through the walls.', see:'Fuel nozzles around the front, and holes in the liner that let in cooling and dilution air.'},
  hpt:{name:'High-pressure turbine', is:'The hardest job in the engine. It takes gas straight from the flame and drives the high-pressure compressor. Its blades are hollow and cooled from inside with compressor air.', see:'Short, stubby blades on a heavy disc, and the tube running forward to the compressor it drives.'},
  ipt:{name:'Intermediate turbine', is:'Drives the intermediate compressor through the middle one of three nested shafts.', see:'Its shaft passes inside the high-pressure shaft and around the low-pressure one.'},
  lpt:{name:'Low-pressure turbine', is:'Takes the energy left in the gas and sends it forward to the fan. Gas at low pressure has little push left, so it takes several wide stages.', see:'Blades grow towards the back as the gas expands. The tips are joined by a shroud ring that stops leaks and vibration.'},
  shaft:{name:'Low-pressure shaft', is:'A long hollow tube through the centre of everything, connecting the last turbine to the front of the engine.', see:'How slim it is for the power it carries.'},
  exhaust:{name:'Exhaust', is:'Speeds up the leftover gas and straightens it. The struts hold the rear bearing.', see:'The cone in the middle, which stops the flow breaking up behind the last turbine disc.'},
  ab:{name:'Afterburner', is:'Sprays raw fuel into the exhaust and lights it. The gas has plenty of oxygen left, partly thanks to the bypass air. Thrust rises by about 60% and fuel flow by several times that.', see:'The ring-shaped gutters, called flameholders. Flame shelters in the slow air behind them instead of being blown out of the back.'},
  nozzle:{name:'Variable nozzle', is:'Hinged petals change the size of the exit. Lighting the afterburner makes the gas swell, so the exit must open or pressure would back up and stall the fan.', see:'Turn the afterburner on and off and watch the petals.'}
};
// Differences that matter on one engine only
window.PARTS_BY_ENGINE = {
  jt8d:{
    fan:{see:'Two stages, not one. The ring part-way up the blades is a mid-span shroud: slim solid blades need it to stop fluttering, and it costs efficiency.'},
    burner:{name:'Combustor cans', is:'Nine separate flame tubes sit in a ring. A single can was easy to test and swap, but nine cans have far more wall to cool than one continuous ring, so later engines moved to the annular type.', see:'Small tubes link the cans. Only some have igniters, and flame spreads through the links.'},
    exhaust:{see:'Hot core gas and cool fan air meet here and leave through one nozzle.'}
  },
  f100:{fan:{is:'Three stages that raise pressure to several times that of the outside air. Fighters need fast, dense exhaust, not a large slow stream.', see:'Blades much shorter than on an airliner engine, with mid-span shrouds.'},
    duct:{is:'Carries a thin stream of fan air round the core. It cools the afterburner walls, then feeds the afterburner.'}},
  trent:{fan:{see:'22 wide, hollow titanium blades with swept tips. They are stiff enough to need no mid-span shroud.'},
    hpc:{is:'Only six stages, because the intermediate compressor has already done the first part of the work. It turns the opposite way to the other two shafts.'}},
  gtf:{fan:{is:'Turns at about 3,280 rpm at the shaft limit, a third of turbine speed. That allows a wide fan without the tips going too far past the speed of sound.', see:'Only 20 blades.'},
    lpc:{is:'The booster sits behind the gear, on the fast side. It turns about three times faster than the fan, so three stages do more work than the same number would on the CFM56.'},
    lpt:{is:'Three stages turning at up to 10,047 rpm. A turbine extracts more from each stage the faster it moves, and the gear is what sets this one free.'}}
};
