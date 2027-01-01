# Tiger at Kursk

A first-person 3D tank game set in the summer of 1943. You command Tiger 331, lead a platoon of tanks and squads of infantry, and capture district flags in a city whose buildings burn, break and collapse. Open-country missions, with the same orders and flags, are included too. So is a large points battle on the steppe, and you can climb out and fight on foot.

## Play

Download the repository (**Code > Download ZIP**), unzip it and open `index.html` in a desktop browser. You need an internet connection, because the page loads three.js and its fonts from the web.

## Orders

| Key | Order |
|---|---|
| F | Advance with me to the flag or spot I am looking at |
| G | Attack it ahead of me |
| T / V | Follow me / hold here |
| Z | Switch between everyone, tanks and infantry |
| E | Command map |

## Your tank

| Key | Action |
|---|---|
| W A S D | Drive |
| Mouse | Look; the turret follows |
| Left click | Fire the main gun |
| Space | Machine guns |
| Right click or Q | Gunner's sight |
| 1 / 2 | Armour-piercing / high-explosive |
| B / C | Binoculars / outside view |
| H / X | Hatch / smoke screen |
| R, mouse wheel | Estimate and set range, if you chose to set it yourself |
| 4 / 5 | Mortar fire / a pair of dive bombers where I am looking |
| N | Follow the dive bomber down, watch its bomb hit, and go back |
| 6 | Set up my flak gun where I am looking |
| Look up + Space | Cupola machine gun against aircraft, with the hatch open |
| L | Climb out of the tank, or back in |
| P / M | Pause / mute |

## On foot

| Key | Action |
|---|---|
| W A S D, Shift, C | Walk, run, crouch |
| 1 / 2 / 3 | MP 40 / Panzerschreck / throw a grenade |
| Left click, right click or Q | Fire, aim |
| R | Reload |

## Files

| File | Contents |
|---|---|
| `index.html` | Page, menus and styles |
| `sound.js` | All sounds, made in code |
| `world.js` | Terrain, sky, lighting, particles |
| `models.js` | Tanks and guns |
| `men.js` | Soldiers |
| `city.js` | City, damage, fire, path finding |
| `command.js` | City battles, orders, flags, command map |
| `infantry.js` | How soldiers think and move, open-country orders and flags |
| `damage.js` | Marks and holes in armour, parts knocked loose, hatches |
| `arms.js` | Rocket launchers, grenades, mortars, flight paths and bombs |
| `planes.js` | The Ju 87 and Il-2 models, their damage and crashes, dive-bombing, the follow camera, engines and sirens |
| `flak.js` | Flak guns, and everyone firing at aircraft |
| `tactics.js` | How tank crews, gun crews and squads fight |
| `battle.js` | Score, points battles, fighting on foot |
| `game.js` | Rules, gunnery, missions, controls |

The battles are invented, set in a real offensive that Germany lost.
