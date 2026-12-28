export type Hold =
  | "item" | "tool" | "sword" | "dagger" | "spear" | "staff" | "wand" | "torch" | "flashlight" | "lantern" | "bucket" | "cup" | "bowl" | "platter"
  | "umbrella" | "flag" | "phone" | "microphone" | "shield" | "pistol" | "rifle" | "launcher" | "heavy" | "hose" | "bow" | "big" | "pole" | "rod"
  | "box" | "tray" | "overhead" | "shoulder" | "cradle" | "armful" | "book" | "camera" | "wheel" | "bar" | "cart" | "rope" | "spyglass" | "guitar"
  | "trumpet" | "violin" | "axe" | "hatchet" | "pickaxe" | "hammer" | "wrench" | "hoe" | "sickle" | "bat" | "mace" | "club" | "brush" | "spoon"
  | "stick" | "pen" | "saw" | "pan" | "knife" | "syringe" | "screwdriver" | "food" | "apple" | "ball" | "grenade" | "key" | "remote" | "radio"
  | "spraycan" | "medkit" | "bag" | "suitcase" | "basket" | "can" | "mug" | "glass" | "bottle" | "potion" | "plate" | "balloon" | "sign" | "shotgun"
  | "smg" | "sniper" | "crossbow" | "bazooka" | "minigun" | "chainsaw" | "extinguisher" | "greatsword" | "greataxe" | "sledgehammer" | "katana"
  | "broom" | "shovel" | "mop" | "rake" | "oar" | "pitchfork" | "crate" | "present" | "barrel" | "pot" | "log" | "sack" | "baby" | "cat" | "map"
  | "tablet" | "newspaper" | "binoculars" | "telescope" | "reins" | "handlebar" | "trolley" | "wheelbarrow" | "lute";

export type Act =
  | "attack" | "attack2" | "attack3" | "heavy" | "charge" | "stab" | "bash" | "block" | "parry" | "kick" | "shove" | "hurt" | "stagger" | "roll"
  | "vault" | "land" | "fire" | "cast" | "throw" | "toss" | "reload" | "equip" | "stow" | "inspect" | "twirl" | "mine" | "chop" | "dig" | "hammer"
  | "saw" | "sweep" | "scrub" | "stir" | "pour" | "paint" | "type" | "write" | "cut" | "flip" | "crank" | "valve" | "pump" | "row" | "haul" | "reel"
  | "yank" | "play" | "drum" | "use" | "knock" | "pickup" | "place" | "scoop" | "give" | "open" | "pull" | "catch" | "dribble" | "juggle" | "eat"
  | "drink" | "sip" | "wave" | "point" | "salute" | "clap" | "highfive" | "fistbump" | "handshake" | "hug" | "handhold" | "facepalm" | "shrug" | "nod"
  | "no" | "think" | "whisper" | "pray" | "beg" | "beckon" | "stop" | "handsup" | "cover" | "crossarms" | "hips" | "doze" | "yawn" | "stretch"
  | "shiver" | "cry" | "flex" | "victory" | "blowkiss" | "sneeze" | "scratch" | "look" | "listen" | "talk" | "shout" | "heal" | "inject" | "revive"
  | "pat" | "call" | "selfie" | "photo" | "tap" | "radio" | "spray" | "page" | "trip" | "dodge";

export const HOLD_LIST =
  "item food apple ball grenade key radio spraycan|tool axe hatchet pickaxe hammer wrench hoe sickle bat mace club saw pan|sword" +
  "|dagger knife syringe screwdriver|spear|staff|wand brush spoon stick pen|torch|flashlight|lantern|bucket medkit bag suitcase basket can" +
  "|cup mug glass bottle potion|bowl plate|platter|umbrella|flag balloon sign|phone remote|microphone|shield|pistol|rifle shotgun smg sniper crossbow" +
  "|launcher bazooka|heavy minigun chainsaw|hose extinguisher|bow|big greatsword greataxe sledgehammer katana|pole broom shovel mop rake oar pitchfork" +
  "|rod|box crate present barrel pot|tray|overhead|shoulder log sack|cradle baby cat|armful|book map tablet newspaper|camera binoculars|wheel" +
  "|bar reins handlebar|cart trolley wheelbarrow|rope|spyglass telescope|guitar lute|trumpet|violin";

export const ACT_LIST =
  "attack .42 @.09|attack2 .42 @.09|attack3 .6 @.16|attack:sword .6 @.1|attack2:sword .6 @.1|attack3:sword .8 @.17|heavy:sword .85 @.2|charge 1 !" +
  "|charge:item 1 !|charge:sword 1 !|charge:tool 1 !|charge:big 1 !|charge:pole 1 !|charge:spear 1 !|charge:staff 1 !|charge:wand 1 !|stab:sword .6 @.12" +
  "|stab .6 @.12|attack:tool .6 @.14|attack2:tool .6 @.1|attack3:tool .8 @.17|heavy:tool .85 @.2|heavy .6 @.16|attack:big .85 @.2|attack2:big .85 @.2" +
  "|attack3:big 1.3 @.42|heavy:big 1.3 @.42|stab:big .62 @.13|attack:spear .62 @.13|attack2:spear .85 @.2|attack3:spear .95 @.18|stab:spear .62 @.13" +
  "|heavy:spear .95 @.18|attack:pole .85 @.2|attack2:pole .85 @.2|attack3:pole 1.3 @.42|heavy:pole 1.3 @.42|attack:staff .62 @.13|attack2:staff .85 @.2" +
  "|attack3:staff 1.3 @.42|attack:dagger .42 @.09|attack2:dagger .6 @.1|attack3:dagger .6 @.1|heavy:dagger .6 @.12|stab:dagger .42 @.09" +
  "|bash:shield .5 @.1|bash .5 @.13|block:shield .8 !|block:sword .8 !|block:tool .8 !|block:big .8 !|block:pole .8 !|block:spear .8 !|block:staff .8 !" +
  "|block .8 !|parry:shield .5 @.05|parry .5 @.05|kick .6 @.17|shove .5 @.13|hurt .4|stagger 1|roll .5|vault .55 @.12|land .35|fire .3 @0" +
  "|fire:pistol .32 @0|fire:shotgun .8 @0 pump=.42|fire:sniper 1.1 @0 bolt=.62|fire:launcher .7 @0|fire:heavy 1 @0 *.09|fire:bow .45 @0" +
  "|fire:wand .7 @.16|fire:staff .9 @.24|cast .7 @.16|cast:staff .9 @.24|throw .55 @.15|toss .6 @.24|throw:box .7 @.24|throw:overhead .7 @.24" +
  "|reload 1.8 @1.3 out=.4 in=1.18|reload:pistol 1.3 @1.02 out=.26 in=.82|reload:shotgun 2.4 @.5 *.6 in=.5|reload:crossbow 1.2 @.7 cocked=.7 bolt=1" +
  "|reload:bow .6 @.5 arrow=.22|reload:launcher 1.8 @1.15 in=1.15|reload:heavy 2.8 @2.1 out=.7 in=2|equip .45 @.3|stow .3 @.24 !|inspect 2.2|twirl .7" +
  "|mine 1.5 @.25 *.5|chop 1.8 @.3 *.6|dig 2 @.45 *1|hammer 1.35 @.22 *.45|saw 1.8 *.6|sweep 2.2 *1.1|scrub 1.8 *.6|stir 2 *1|pour 1.4 @.5 !" +
  "|pour:can 1.4 @.5 !|pour:bucket 1.4 @.5 !|paint 4.8 *2.4|type 1.6 *.8|write 1.8 *.9|cut 1.2 @.14 *.3|flip .7 @.22|crank 1.6 *.8|valve 2.4 *1.2" +
  "|pump 1.6 @.4 *.8|row 3.2 @.5 *1.6|row:pole 3 @.3 *1.5|haul 2 @.35 *1|cast:rod 1 @.36 !|reel 1.6 *.4|yank .7 @.14|play 2 *1|play:guitar 2 *.5" +
  "|play:violin 2 *1|play:trumpet 2 *1|drum 2 *.5|use .45 @.16|knock .9 @.12 *.3|pickup .8 @.34|pickup:staff .62 @.34|pickup:spear .62 @.34" +
  "|pickup:pole .62 @.34|pickup:bow .62 @.34|pickup:bucket .62 @.34|pickup:lantern .62 @.34|pickup:cart .5 @.22|place:cart .5 @.22" +
  "|pickup:shoulder 1.2 @.4|scoop 1.1 @.4|pickup:box 1 @.4|pickup:overhead 1.3 @.4|place .55 @.24|place:box .9 @.42|place:overhead 1.2 @.7" +
  "|place:shoulder 1.2 @.7|give 1.2 @.35 !|give:box 1.2 @.35 !|open .8 @.35|pull .75 @.34|catch .6 @.14|dribble 2 @.25 *.5|juggle 2 *.6|eat 1.5 *.3" +
  "|eat:spoon 2.6 @.62 *1.3|drink 1.7 *.42|sip 1 @.4|wave 1.4 *.56|point 1.4 !|salute 1.2 !|clap 1.4 @.17 *.34|highfive .7 @.2|fistbump .65 @.2" +
  "|handshake 1.35 *.45|hug 1.8 *1.2 !|handhold 2 !|facepalm 1.4 !|shrug 1.1|nod .9 *.45|no 1 *.5|think 2.6 *2.6 !|whisper 1.6 !|pray 2 !|beg 1.6 *.5 !" +
  "|beckon 1.2 *.5|stop 1.2 !|handsup 2 !|cover 1.4 !|crossarms 2 !|hips 2 !|doze 3.2 *3.2|yawn 1.9|stretch 2|shiver 1.4 *.14|cry 2 *.5|flex 2 *2 !" +
  "|victory 1.5 *.5|blowkiss 1.2 @.55|sneeze 1 @.5|scratch 1.2 *.24|look 3 *3 !|listen 1.6 !|talk 2 *2|shout 1.4 !|heal 1.8 *.6|inject 1 @.42" +
  "|revive 2.2 @.28 *.55|pat 1.6 *.4|call 2.4 !|selfie 1.6 @.7 !|photo:camera 1.6 @.7 !|photo 1.6 @.7 !|tap 1.6 *.8|radio 1.8 !|spray:hose 1.6 *1.2 !" +
  "|spray 1.6 *.8|page:book .85 @.32|page .6 @.3|trip .9|dodge .45";
