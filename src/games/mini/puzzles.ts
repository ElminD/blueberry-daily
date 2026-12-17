import type { MiniPuzzle } from './rules';

/** One puzzle a day, Day 12 first. Clues are in numbered order, across first. */
export const PUZZLES: readonly MiniPuzzle[] = [
  {
    // 1
    rows: ['##gum', 'piano', 'admit', 'teeth', 'has##'],
    across: ['Chewy stuff for blowing bubbles', 'Keyboard instrument with 88 keys', 'Own up to', 'Chompers you brush twice a day', 'Owns'],
    down: ['Chess, checkers and Go', 'Inch or foot, for one', 'Night flier drawn to lamps', 'Trail through the woods', 'Lightbulb moment'],
  },
  {
    // 2
    rows: ['##had', 'bravo', 'robin', 'aside', 'get##'],
    across: ['Owned', 'Cry of well done at the opera', 'Batman\'s young sidekick', 'Actor\'s remark to the audience', 'Obtain'],
    down: ['Routine you repeat without thinking', 'Eager, as a reader', 'Finished', 'Boast', 'Valentine\'s Day bloom'],
  },
  {
    // 3
    rows: ['ice##', 'roast', 'issue', 'stems', '##lot'],
    across: ['Hockey rink surface', 'Cook in the oven, as a turkey', 'One edition of a magazine', 'Flower supports', 'Place to park'],
    down: ['Colored ring in the eye', 'Amount you pay', 'Painter\'s stand', 'Japanese heavyweight wrestling', 'Quiz\'s tougher cousin'],
  },
  {
    // 4
    rows: ['sack#', 'icon#', 'tubes', '#trek', '#easy'],
    across: ['Burlap bag of potatoes', 'Little picture on a phone screen', 'Toothpaste containers', 'Long, tough hike', 'Not hard'],
    down: ['Dog command that earns a treat', 'Less than 90 degrees, as an angle', 'Hooded snake that rises to strike', 'Where legs bend', 'Place for clouds and stars'],
  },
  {
    // 5
    rows: ['#arm#', 'spool', 'argue', 'young', '#net#'],
    across: ['Elbow\'s place', 'Thread holder', 'Fight with words', 'Not old', 'Tennis court divider'],
    down: ['Cook\'s cover-up', 'Charming rascal', 'Climb onto, as a horse', 'Speak', 'Turkey drumstick'],
  },
  {
    // 6
    rows: ['#sea#', 'rings', 'extra', 'steel', 'three'],
    across: ['Where whales swim', 'Wedding bands and the like', 'Added bonus', 'Strong metal in skyscrapers', 'Number in a trio'],
    down: ['After fifth', 'Key pressed to submit', 'See eye to eye', 'Take five', 'Store event with markdowns'],
  },
  {
    // 7
    rows: ['#crab', '#rule', 'salad', 'ever#', 'term#'],
    across: ['Sideways scuttler at the beach', 'Guideline to follow', 'Bowl of greens with dressing', 'At any time', 'Semester, for one'],
    down: ['Want badly, like a snack', 'Monarch or measuring stick', 'Morning wake up sound', 'Where you sleep', 'Tennis match segment'],
  },
  {
    // 8
    rows: ['##lab', 'opera', 'river', 'clean', 'all##'],
    across: ['Place for experiments', 'Carmen or La Boheme', 'Mississippi or Missouri', 'Free of dirt', 'Every single one'],
    down: ['Flat and even', 'Length times width', 'Red farm building', 'Killer whale', 'Tablet hidden in a pet\'s treat'],
  },
  {
    // 9
    rows: ['##cow', 'slope', 'times', 'event', 'pet##'],
    across: ['Source of milk', 'Ski hill', 'Multiplied by, in math', 'Big happening, like a parade', 'Cat or dog at home'],
    down: ['Icy visitor with a tail', 'Not shut', 'Direction to drive from Iowa to California', 'One stair', 'Reside'],
  },
  {
    // 10
    rows: ['##sin', 'spore', 'allow', 'gains', 'end##'],
    across: ['Pride or greed, for example', 'Mushroom\'s reproductive cell', 'Permit', 'Profits', 'Last part'],
    down: ['Not liquid or gas', 'Tool for smoothing wrinkles', 'What an anchor reports', 'Wise person, or a seasoning herb', 'Blueprint for the day'],
  },
  {
    // 11
    rows: ['##spa', 'actor', 'gloom', 'early', 'dye##'],
    across: ['Place for massages', 'Person who might win an Oscar', 'Dark, sad mood', 'Ahead of schedule', 'Change hair color'],
    down: ['Shop', 'Place to swim laps', 'Military branch for soldiers', 'Like fine cheese', 'Potter\'s material'],
  },
  {
    // 12
    rows: ['emit#', 'lemon', 'snake', 'edges', '#sent'],
    across: ['Give off, as light', 'Sour yellow fruit', 'Slithering reptile', 'Borders', 'Mailed'],
    down: ['Otherwise', 'Fixes, as a sock', 'Picture', 'Arcade coin', 'Bird\'s home'],
  },
  {
    // 13
    rows: ['#ram#', 'comes', 'apple', 'below', '#den#'],
    across: ['Male sheep', 'Arrives', 'Company behind the iPhone', 'Under', 'Lion\'s home'],
    down: ['Lassoed', 'Plenty', 'Cantaloupe or honeydew', 'Yellow taxi', 'Stitch with a needle'],
  },
  {
    // 14
    rows: ['#bad#', 'money', 'eagle', 'treat', '#dry#'],
    across: ['Not good', 'Cash', 'Two under par in golf', 'Halloween candy', 'Not wet'],
    down: ['Get on a plane', 'Rage', 'Make late', 'Came across', 'So far, as in not ___'],
  },
  {
    // 15
    rows: ['#seal', 'stage', 'notes', 'ovens', 'went#'],
    across: ['Flippered ocean mammal', 'Spot for performers', 'Do, re and mi', 'Places to bake cookies', 'Departed'],
    down: ['Range with burners', 'Gobbled up', 'Spy, perhaps', 'Not as much', 'Winter flakes'],
  },
  {
    // 16
    rows: ['##gas', 'march', 'aware', 'laced', 'eye##'],
    across: ['Fuel pumped at a station', 'Month after February', 'Conscious of', 'Tied, as shoes', 'Organ for seeing'],
    down: ['Elegant movement', 'Unit of farmland', 'Backyard storage building', 'Like a bull or a rooster', 'Not at home'],
  },
  {
    // 17
    rows: ['#slow', '#cane', 'rapid', 'also#', 'teen#'],
    across: ['Not fast', 'Walking stick', 'Quick', 'Too', 'Someone between 13 and 19'],
    down: ['Fish skin or weighing device', 'Brief slip, as in memory', 'Veggie that makes you cry', 'Tie the knot', 'Rodent in a maze'],
  },
  {
    // 18
    rows: ['#grab', '#lane', 'badge', 'oral#', 'were#'],
    across: ['Snatch', 'Strip on a highway or in a pool', 'Sheriff\'s shiny emblem', 'Spoken', 'Past of are'],
    down: ['Harsh bright light', 'Same backward and forward, and spots planes', 'What two meeting lines form', 'Honey maker', 'Ribbon on a gift'],
  },
  {
    // 19
    rows: ['#dad#', 'solar', 'ozone', 'fence', 'angel'],
    across: ['Father, informally', 'Powered by the sun', 'Gas layer that shields Earth from UV rays', 'Barrier around a pasture', 'Heavenly messenger'],
    down: ['Twelve', 'Together with, as in come ___', 'Tango or waltz, for one', 'Couch', 'Fishing gadget'],
  },
  {
    // 20
    rows: ['#that', '#halo', 'seven', 'user#', 'bent#'],
    across: ['This and ___', 'Angel\'s ring of light', 'Number of days in a week', 'Person logged in', 'Not straight'],
    down: ['Plural of this', 'Safe refuge', 'Wide awake', '2,000 pounds, in the U.S.', 'Long sandwich'],
  },
  {
    // 21
    rows: ['#raw#', 'color', 'above', 'toned', '#ten#'],
    across: ['Uncooked', 'Red or blue, for one', 'Overhead', 'Fit and firm, as muscles', 'Fingers on two hands'],
    down: ['Mechanical helper, like R2-D2', 'How Kevin was left at home in a 1990 movie', 'Made on a loom', 'Tabby, for one', 'Stop sign shade'],
  },
  {
    // 22
    rows: ['##few', 'pride', 'large', 'armed', 'yes##'],
    across: ['Not many', 'Group of lions', 'Big', 'Holding a weapon', 'Opposite of no'],
    down: ['Companies', 'Rim', 'Dandelion in a lawn', 'Drama on stage', 'Not common'],
  },
  {
    // 23
    rows: ['item#', 'core#', 'yards', '#soil', '#tray'],
    across: ['One thing on a list', 'Apple\'s center', 'Football gains', 'Dirt in a garden', 'Cafeteria carrier'],
    down: ['Slippery, like winter roads', 'Crisp breakfast bread', 'Mistake', 'News outlets', 'Like a fox'],
  },
  {
    // 24
    rows: ['#chef', '#real', 'tangy', 'once#', 'peer#'],
    across: ['Person on a cooking competition show', 'Not fake', 'Sharp and zesty, like lemonade', 'One time', 'Look closely'],
    down: ['Wading bird with long legs', 'For this reason', 'Raring to go', 'Soar through the air', 'Spinning toy'],
  },
  {
    // 25
    rows: ['map##', 'aroma', 'scrub', 'shell', '##see'],
    across: ['Road trip guide', 'Pleasant smell', 'Wash vigorously', 'Clam\'s armor', 'Spot'],
    down: ['Catholic church service', 'Curved bridge support', 'Tiny skin openings', 'Donkey and horse cross', 'Competent'],
  },
  {
    // 26
    rows: ['#onto', '#lord', 'lived', 'oven#', 'weld#'],
    across: ['Up on', 'Noble title', 'Was alive', 'Where a casserole bakes', 'Join metal with heat'],
    down: ['Martini garnish', 'Long fiction book', 'Fashion fad', 'Not even', 'Not high'],
  },
  {
    // 27
    rows: ['#stop', 'shape', 'pasta', 'alter', 'need#'],
    across: ['Halt', 'Circle, for one', 'Spaghetti or penne', 'Change', 'Require'],
    down: ['Layered sedimentary rock', 'Flavor sense on the tongue', 'Chose', 'Fruit with a narrow top', 'Length of a bridge'],
  },
  {
    // 28
    rows: ['#from', 'slate', 'pants', 'urges', 'deer#'],
    across: ['Starting at', 'Gray roofing stone', 'Jeans or slacks', 'Strong desires', 'Bambi, for one'],
    down: ['Emergency signal fire', 'Mountain chain', 'Sea swimmer known to hold hands while sleeping', 'Disorderly state', 'Potato, casually'],
  },
  {
    // 29
    rows: ['tales', 'arise', 'sense', 'knead', '#any#'],
    across: ['Stories', 'Get out of bed', 'Sight or smell', 'Work dough by hand', 'Do you have ___ questions?'],
    down: ['Chore', 'Stadium for games', 'Fabric for tablecloths', 'Written school assignment', 'Something planted to grow a flower'],
  },
  {
    // 30
    rows: ['pest#', 'oath#', 'proof', '#nose', '#sled'],
    across: ['Nuisance', 'Solemn promise', 'Evidence', 'Face part that smells', 'Snow vehicle'],
    down: ['Soda, in the Midwest', 'Gets paid for work', 'Seat without a back', 'Not these', 'Gave food to'],
  },
];
