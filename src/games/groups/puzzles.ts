// The 30 puzzles of Four of a Kind. Puzzle 1 is for Thursday, December 17, 2026.
//
// Each puzzle lists its four groups from easiest to hardest (yellow, green, blue, pink). A group's
// position is its difficulty. `kind` says how it works: "category" is plain membership, anything
// else is wordplay. `why` explains the tiles that look like they fit another group too, so a
// second full solution can be ruled out.
//
// How each puzzle was checked: every one of the 16 tiles was tried in the other three groups, and
// for every tile that fits two, the other group was counted. A swap only makes a second solution
// if the other group could still be filled with four fitting tiles. None can.
export type GroupKind = 'category' | 'compound' | 'hidden' | 'sound' | 'double' | 'letters';

export interface PuzzleGroup {
  label: string;
  kind: GroupKind;
  tiles: [string, string, string, string];
}

export interface Why {
  tile: string;
  note: string;
}

export interface Puzzle {
  groups: [PuzzleGroup, PuzzleGroup, PuzzleGroup, PuzzleGroup];
  why: Why[];
}

const c = (label: string, ...tiles: [string, string, string, string]): PuzzleGroup => ({ label, kind: 'category', tiles });
const w = (kind: Exclude<GroupKind, 'category'>, label: string, ...tiles: [string, string, string, string]): PuzzleGroup => ({
  label,
  kind,
  tiles,
});

export const PUZZLES: Puzzle[] = [
  // 1
  {
    groups: [
      c('Planets', 'Venus', 'Saturn', 'Earth', 'Neptune'),
      c('Candy bars', 'Twix', 'Snickers', 'Milky Way', 'Mars'),
      c('Shades of blue', 'Navy', 'Sky', 'Royal', 'Baby'),
      w('compound', '___berry', 'Blue', 'Straw', 'Rasp', 'Goose'),
    ],
    why: [
      { tile: 'Mars', note: 'A planet too, but Venus, Saturn, Earth and Neptune already make four planets, so Mars is the candy bar.' },
      { tile: 'Milky Way', note: 'Sounds like space, but it is a candy bar. It is not a planet.' },
      { tile: 'Blue', note: 'A color, but Navy, Sky, Royal and Baby are the shades of blue. Blue itself takes "berry".' },
    ],
  },
  // 2
  {
    groups: [
      c('Dog breeds', 'Beagle', 'Poodle', 'Collie', 'Boxer'),
      c('Cat breeds', 'Siamese', 'Persian', 'Manx', 'Bengal'),
      c('Small pets', 'Hamster', 'Gerbil', 'Guinea Pig', 'Ferret'),
      w('compound', '___fish', 'Gold', 'Sword', 'Cat', 'Jelly'),
    ],
    why: [
      { tile: 'Cat', note: 'A pet, but not a small one and not a breed. Catfish is the only home that leaves four tiles in every group.' },
      { tile: 'Gold', note: 'Goldfish are pets, but the small pets are already Hamster, Gerbil, Guinea Pig and Ferret.' },
      { tile: 'Bengal', note: 'Also a tiger, but there is no big cat group here. It is a cat breed.' },
    ],
  },
  // 3
  {
    groups: [
      c('Pizza toppings', 'Pepperoni', 'Mushroom', 'Olives', 'Sausage'),
      c('Cheeses', 'Cheddar', 'Swiss', 'Gouda', 'Brie'),
      w('hidden', 'Hide a body part', 'Charm', 'Legend', 'Hipster', 'Chinese'),
      w('compound', '___ roll', 'Egg', 'Cinnamon', 'Sushi', 'Spring'),
    ],
    why: [
      { tile: 'Swiss', note: 'Swiss roll is a cake, but Cheddar, Gouda and Brie need Swiss to make four cheeses.' },
      { tile: 'Chinese', note: 'Hides "chin". No tile in another group hides a body part.' },
      { tile: 'Sausage', note: 'Fits no roll or cheese. It stays a pizza topping.' },
    ],
  },
  // 4
  {
    groups: [
      c('Iowa cities', 'Ames', 'Dubuque', 'Davenport', 'Waterloo'),
      c('Great Lakes', 'Erie', 'Huron', 'Ontario', 'Superior'),
      c('Midwest states', 'Ohio', 'Kansas', 'Nebraska', 'Michigan'),
      w('hidden', 'Hide an animal', 'Pigment', 'Cowboy', 'Scatter', 'Antique'),
    ],
    why: [
      { tile: 'Michigan', note: 'A Great Lake too, but the lakes are already Erie, Huron, Ontario and Superior. Ohio, Kansas and Nebraska need Michigan.' },
      { tile: 'Ontario', note: 'A Canadian province, but no group is about Canada. It is a Great Lake.' },
      { tile: 'Waterloo', note: 'Also a battle in Belgium, but this one is a city in Iowa.' },
    ],
  },
  // 5
  {
    groups: [
      c('First names of the Beatles', 'John', 'Paul', 'George', 'Ringo'),
      c('Pixar movies', 'Up', 'Coco', 'Soul', 'Cars'),
      c('Instruments', 'Guitar', 'Piano', 'Violin', 'Flute'),
      w('compound', '___star', 'Rock', 'Pop', 'Movie', 'Super'),
    ],
    why: [
      { tile: 'Soul', note: 'Sounds like a kind of music with Rock and Pop, but there is no music-style group. It is a Pixar movie.' },
      { tile: 'Rock', note: 'Rock and Pop look like genres, but only star fits them both with Movie and Super.' },
      { tile: 'Pop', note: 'Same as Rock: a rock star and a pop star, and a movie star and a superstar.' },
    ],
  },
  // 6
  {
    groups: [
      c('Birds', 'Robin', 'Finch', 'Wren', 'Sparrow'),
      c('Winter sports', 'Curling', 'Luge', 'Skiing', 'Hockey'),
      c('Chess pieces', 'Rook', 'Pawn', 'Bishop', 'Knight'),
      w('double', 'Ways to complain', 'Grouse', 'Carp', 'Beef', 'Squawk'),
    ],
    why: [
      { tile: 'Rook', note: 'A bird, but Robin, Finch, Wren and Sparrow are four birds already. Pawn, Bishop and Knight need the Rook.' },
      { tile: 'Grouse', note: 'A bird too, but the birds are full. To grouse is to complain, and Carp, Beef and Squawk need it.' },
      { tile: 'Squawk', note: 'A bird sound, not a bird. To squawk about something is to complain.' },
    ],
  },
  // 7
  {
    groups: [
      c('Weather', 'Hail', 'Sleet', 'Fog', 'Drizzle'),
      c('Metals', 'Copper', 'Zinc', 'Tin', 'Lead'),
      c('Golf clubs', 'Driver', 'Putter', 'Wedge', 'Iron'),
      w('hidden', 'Hide a number', 'Tungsten', 'Weight', 'Phone', 'Canine'),
    ],
    why: [
      { tile: 'Iron', note: 'A metal, but Copper, Zinc, Tin and Lead are four metals. Driver, Putter and Wedge need the Iron.' },
      { tile: 'Tungsten', note: 'A metal, but the metals are full without it and the golf clubs have no room. It hides "ten".' },
      { tile: 'Canine', note: 'A dog word, but there is no dog group. It hides "nine".' },
      { tile: 'Lead', note: 'Also a verb and a pencil part, but no group wants that. It is the fourth metal.' },
    ],
  },
  // 8
  {
    groups: [
      c('Breakfast drinks', 'Coffee', 'Tea', 'Juice', 'Milk'),
      c('Kitchen tools', 'Spatula', 'Whisk', 'Ladle', 'Tongs'),
      c('Spices', 'Pepper', 'Ginger', 'Nutmeg', 'Paprika'),
      w('compound', '___cake', 'Cup', 'Pan', 'Cheese', 'Short'),
    ],
    why: [
      { tile: 'Coffee', note: 'Coffee cake is real, but then the drinks would have only Tea, Juice and Milk. Both Coffee and Tea are needed as drinks.' },
      { tile: 'Cup', note: 'A thing in a kitchen, but the tools are four already. Cupcake is the cake word.' },
      { tile: 'Pan', note: 'Same: a pan is kitchen gear, but Pancake needs it.' },
    ],
  },
  // 9
  {
    groups: [
      c('Santa reindeer', 'Dasher', 'Prancer', 'Comet', 'Cupid'),
      c('On a Christmas tree', 'Tinsel', 'Ornament', 'Garland', 'Star'),
      c('In the night sky', 'Moon', 'Meteor', 'Galaxy', 'Planet'),
      w('hidden', 'Hide a tree', 'Pineapple', 'Firework', 'Cashew', 'Oakland'),
    ],
    why: [
      { tile: 'Comet', note: 'It is in the sky, but Moon, Meteor, Galaxy and Planet make four. Comet is needed as a reindeer.' },
      { tile: 'Star', note: 'A sky thing too, but the tree needs it: Tinsel, Ornament and Garland make only three.' },
      { tile: 'Firework', note: 'Lights up the night sky, but Moon, Meteor, Galaxy and Planet are four. It hides "fir".' },
    ],
  },
  // 10
  {
    groups: [
      c('Car parts', 'Wheel', 'Brake', 'Bumper', 'Engine'),
      c('On a game show', 'Buzzer', 'Podium', 'Jackpot', 'Prize'),
      w('compound', '___board', 'Score', 'Dash', 'Skate', 'Chalk'),
      w('hidden', 'Hide a color', 'Blueprint', 'Scared', 'Tangle', 'Marigold'),
    ],
    why: [
      { tile: 'Dash', note: 'Cars have a dash, but the car parts are four already. Dashboard goes with the boards.' },
      { tile: 'Score', note: 'A game show keeps score, but Buzzer, Podium, Jackpot and Prize are the four. Scoreboard needs Score.' },
      { tile: 'Marigold', note: 'Hides "gold". It is a flower, but no flower group exists.' },
    ],
  },
  // 11
  {
    groups: [
      c('Baby animals', 'Kitten', 'Lamb', 'Cub', 'Foal'),
      c('Dog commands', 'Sit', 'Stay', 'Fetch', 'Heel'),
      c('Parts of the leg', 'Calf', 'Shin', 'Knee', 'Ankle'),
      w('compound', '___dog', 'Hot', 'Top', 'Under', 'Prairie'),
    ],
    why: [
      { tile: 'Calf', note: 'A baby cow, but Kitten, Lamb, Cub and Foal are four babies. Shin, Knee and Ankle need the Calf.' },
      { tile: 'Heel', note: 'A part of the foot, but Sit, Stay and Fetch need Heel to be four commands.' },
      { tile: 'Fetch', note: 'Fits no other group. It is a command, not a part of the leg or a dog word.' },
    ],
  },
  // 12
  {
    groups: [
      c('Presidents', 'Adams', 'Grant', 'Truman', 'Taylor'),
      c('State capitals', 'Lincoln', 'Madison', 'Jackson', 'Denver'),
      c('Old West', 'Saloon', 'Sheriff', 'Outlaw', 'Stagecoach'),
      w('compound', 'Fort ___', 'Knox', 'Worth', 'Dodge', 'Wayne'),
    ],
    why: [
      { tile: 'Lincoln', note: 'Also a president, like Madison and Jackson. But Adams, Grant, Truman and Taylor are four presidents, and Denver is the only capital that is not.' },
      { tile: 'Madison', note: 'A president, and Fort Madison is in Iowa. Still the capital of Wisconsin: the capitals need Madison, Lincoln, Jackson and Denver.' },
      { tile: 'Dodge', note: 'Dodge City is Old West, but Saloon, Sheriff, Outlaw and Stagecoach are four. Fort Dodge is in Iowa.' },
    ],
  },
  // 13
  {
    groups: [
      c('Hats', 'Beret', 'Fedora', 'Beanie', 'Cap'),
      c('Shoes', 'Sneaker', 'Loafer', 'Sandal', 'Pump'),
      c('Fabrics', 'Velvet', 'Satin', 'Tweed', 'Wool'),
      w('double', 'Block up', 'Clog', 'Jam', 'Plug', 'Dam'),
    ],
    why: [
      { tile: 'Clog', note: 'A shoe too, but Sneaker, Loafer, Sandal and Pump are four. Jam, Plug and Dam need Clog.' },
      { tile: 'Cap', note: 'You can cap a bottle to close it, but the hats need it: Beret, Fedora and Beanie make three.' },
      { tile: 'Pump', note: 'Also something at a gas station. Here it is a shoe.' },
    ],
  },
  // 14
  {
    groups: [
      c('Feathered friends', 'Crow', 'Dove', 'Swan', 'Owl'),
      c('Money', 'Dollar', 'Peso', 'Euro', 'Yen'),
      c('Insects', 'Moth', 'Wasp', 'Beetle', 'Flea'),
      w('sound', 'Sound like a letter', 'Sea', 'Bee', 'Why', 'Jay'),
    ],
    why: [
      { tile: 'Jay', note: 'A bird, but Crow, Dove, Swan and Owl are four. Jay sounds like the letter J.' },
      { tile: 'Bee', note: 'An insect, but Moth, Wasp, Beetle and Flea are four. Bee sounds like B.' },
      { tile: 'Why', note: 'Not an animal or money. It sounds like Y.' },
    ],
  },
  // 15
  {
    groups: [
      c('State fair food', 'Funnel Cake', 'Pork Chop', 'Lemonade', 'Cotton Candy'),
      c('Parts of an ear of corn', 'Husk', 'Cob', 'Kernel', 'Silk'),
      c('Farm machines', 'Tractor', 'Combine', 'Plow', 'Baler'),
      w('compound', '___field', 'Corn', 'Air', 'Battle', 'Mine'),
    ],
    why: [
      { tile: 'Corn', note: 'Looks like it belongs with Husk, Cob, Kernel and Silk, but those are four. Cornfield needs it.' },
      { tile: 'Silk', note: 'Also a fabric, but there is no fabric group. It is the thread on an ear of corn.' },
      { tile: 'Combine', note: 'Also a verb, but with Tractor, Plow and Baler it is a machine.' },
    ],
  },
  // 16
  {
    groups: [
      c('Card suits', 'Heart', 'Spade', 'Club', 'Diamond'),
      c('Organs', 'Lung', 'Liver', 'Kidney', 'Brain'),
      c('Kinds of beans', 'Lima', 'Pinto', 'Soy', 'Black'),
      w('hidden', 'Start with a vehicle', 'Carpet', 'Vanilla', 'Subtle', 'Business'),
    ],
    why: [
      { tile: 'Heart', note: 'An organ, but Lung, Liver, Kidney and Brain are four. Spade, Club and Diamond need the Heart.' },
      { tile: 'Kidney', note: 'A bean too, but Lima, Pinto, Soy and Black are four. It is an organ.' },
      { tile: 'Black', note: 'A color, but no color group exists. It is a bean.' },
    ],
  },
  // 17
  {
    groups: [
      c('Oceans', 'Atlantic', 'Pacific', 'Arctic', 'Indian'),
      c('Continents', 'Africa', 'Asia', 'Europe', 'Antarctica'),
      c('Countries', 'Brazil', 'Japan', 'Kenya', 'Australia'),
      w('hidden', 'Hide a country', 'Peruse', 'Woman', 'Malice', 'Miranda'),
    ],
    why: [
      { tile: 'Australia', note: 'A continent and a country. Antarctica is no country, so Africa, Asia, Europe and Antarctica fill the continents.' },
      { tile: 'Antarctica', note: 'Cannot be a country, so it must be a continent.' },
      { tile: 'Miranda', note: 'Hides "Iran" (and Peruse hides "Peru", Woman "Oman", Malice "Mali"). None of these is a country itself.' },
    ],
  },
  // 18
  {
    groups: [
      c('Talent show acts', 'Singer', 'Magician', 'Juggler', 'Comedian'),
      c('Ways to cook', 'Fry', 'Boil', 'Bake', 'Steam'),
      c('Reality TV staples', 'Confessional', 'Challenge', 'Elimination', 'Finale'),
      w('double', 'Ways to tease', 'Roast', 'Rib', 'Kid', 'Needle'),
    ],
    why: [
      { tile: 'Roast', note: 'A way to cook, but Fry, Boil, Bake and Steam are four. To roast someone is to tease them, and Rib, Kid and Needle need it.' },
      { tile: 'Rib', note: 'Sounds like food for the cooking group, but it is no way to cook. To rib is to tease.' },
      { tile: 'Challenge', note: 'Could be anywhere, but only the reality staples have room for it.' },
    ],
  },
  // 19
  {
    groups: [
      c('Punctuation', 'Comma', 'Colon', 'Period', 'Hyphen'),
      c('Greek letters', 'Beta', 'Gamma', 'Omega', 'Sigma'),
      c('Radio alphabet words', 'Alpha', 'Bravo', 'Charlie', 'Delta'),
      w('letters', 'Read the same backward', 'Level', 'Radar', 'Civic', 'Kayak'),
    ],
    why: [
      { tile: 'Alpha', note: 'A Greek letter, but Beta, Gamma, Omega and Sigma are four. Bravo and Charlie need Alpha and Delta.' },
      { tile: 'Delta', note: 'Same: Greek letter and radio word. The Greek group is full without it.' },
      { tile: 'Colon', note: 'Also an organ, but no organ group exists here.' },
    ],
  },
  // 20
  {
    groups: [
      c('Trees', 'Maple', 'Oak', 'Pine', 'Birch'),
      c('Flowers', 'Tulip', 'Daisy', 'Orchid', 'Rose'),
      c('Computer parts', 'Mouse', 'Keyboard', 'Monitor', 'Printer'),
      w('compound', '___pad', 'Lily', 'Note', 'Launch', 'Sketch'),
    ],
    why: [
      { tile: 'Lily', note: 'A flower, but Tulip, Daisy, Orchid and Rose are four. Lily pad is the water plant leaf.' },
      { tile: 'Mouse', note: 'Mouse pad is real, but the computer parts need Mouse: Keyboard, Monitor and Printer make three.' },
      { tile: 'Sketch', note: 'Not a computer part. Sketch pad fits with Lily, Note and Launch.' },
    ],
  },
  // 21
  {
    groups: [
      c('Condiments', 'Ketchup', 'Mayo', 'Relish', 'Salsa'),
      c('Fruits', 'Apple', 'Melon', 'Kiwi', 'Cherry'),
      c('Shades of yellow', 'Mustard', 'Lemon', 'Canary', 'Banana'),
      w('compound', '___stick', 'Chop', 'Drum', 'Lip', 'Match'),
    ],
    why: [
      { tile: 'Mustard', note: 'A condiment, but Ketchup, Mayo, Relish and Salsa are four. Mustard is a yellow.' },
      { tile: 'Banana', note: 'A fruit, but Apple, Melon, Kiwi and Cherry are four. Banana and Lemon are yellows.' },
      { tile: 'Drum', note: 'A drumstick is also chicken, but there is no chicken group. It goes with Chop, Lip and Match.' },
    ],
  },
  // 22
  {
    groups: [
      c('Singing voices', 'Soprano', 'Alto', 'Tenor', 'Baritone'),
      c('Brass instruments', 'Trumpet', 'Trombone', 'Tuba', 'Bugle'),
      c('Fish', 'Bass', 'Trout', 'Salmon', 'Perch'),
      w('double', 'Animals that are also verbs', 'Duck', 'Badger', 'Wolf', 'Parrot'),
    ],
    why: [
      { tile: 'Bass', note: 'A singing voice, but Soprano, Alto, Tenor and Baritone are four. Bass is a fish.' },
      { tile: 'Perch', note: 'To perch is a verb, but Duck, Badger, Wolf and Parrot are four animals that are verbs. Perch is a fish.' },
      { tile: 'Duck', note: 'A bird, but there is no bird group. To duck is to dodge.' },
    ],
  },
  // 23
  {
    groups: [
      c('Parts of a cat', 'Whisker', 'Paw', 'Nose', 'Claw'),
      c('Chicken pieces', 'Breast', 'Thigh', 'Nugget', 'Wing'),
      c('Parts of a plane', 'Cockpit', 'Propeller', 'Fuselage', 'Cabin'),
      w('double', 'Follow closely', 'Tail', 'Shadow', 'Dog', 'Trail'),
    ],
    why: [
      { tile: 'Wing', note: 'A plane part, but Cockpit, Propeller, Fuselage and Cabin are four. Breast, Thigh and Nugget need Wing.' },
      { tile: 'Tail', note: 'A cat part and a plane part, but Shadow, Dog and Trail need it: to tail someone is to follow them.' },
      { tile: 'Nose', note: 'A plane has a nose too, but the plane parts are full. Whisker, Paw and Claw need the Nose.' },
    ],
  },
  // 24
  {
    groups: [
      c('Coins', 'Penny', 'Nickel', 'Dime', 'Quarter'),
      c('Money slang', 'Dough', 'Bread', 'Bucks', 'Cabbage'),
      c('Parts of a game', 'Frame', 'Inning', 'Round', 'Set'),
      w('compound', '___ change', 'Loose', 'Spare', 'Pocket', 'Small'),
    ],
    why: [
      { tile: 'Quarter', note: 'A part of a football game, but Frame, Inning, Round and Set are four. Penny, Nickel and Dime need Quarter.' },
      { tile: 'Spare', note: 'A bowling word like Frame, but a spare is a score, not a part of the game. Spare change.' },
      { tile: 'Pocket', note: 'Coins live in pockets, but Pocket is no coin. Pocket change, like loose, spare and small change.' },
    ],
  },
  // 25
  {
    groups: [
      c('Sea mammals', 'Dolphin', 'Whale', 'Walrus', 'Manatee'),
      c('Shellfish', 'Clam', 'Crab', 'Oyster', 'Lobster'),
      c('Ways to fasten or close', 'Seal', 'Latch', 'Lock', 'Zip'),
      w('letters', 'Start with a silent letter', 'Knife', 'Knot', 'Wrist', 'Gnat'),
    ],
    why: [
      { tile: 'Seal', note: 'A sea mammal, but Dolphin, Whale, Walrus and Manatee are four. Seal means to close.' },
      { tile: 'Knot', note: 'To knot is to fasten, but Seal, Latch, Lock and Zip are four. Knot starts with a silent K.' },
      { tile: 'Clam', note: 'Clam up means go quiet, but here it is plainly a shellfish.' },
    ],
  },
  // 26
  {
    groups: [
      c('Shapes', 'Circle', 'Triangle', 'Oval', 'Rectangle'),
      c('Measures of length', 'Inch', 'Mile', 'Meter', 'Yard'),
      c('Parts of a home', 'Attic', 'Garage', 'Porch', 'Basement'),
      w('compound', '___ root', 'Square', 'Cube', 'Arrow', 'Tap'),
    ],
    why: [
      { tile: 'Square', note: 'A shape, but Circle, Triangle, Oval and Rectangle are four. Square root is the math one.' },
      { tile: 'Cube', note: 'A solid shape, but also the cube root, and not a flat shape like the others.' },
      { tile: 'Yard', note: 'Part of a property, but Attic, Garage, Porch and Basement are four. Yard is a length.' },
    ],
  },
  // 27
  {
    groups: [
      c('Things from the 2000s', 'iPod', 'Crocs', 'Heelys', 'Webkinz'),
      c('Fairy tale characters', 'Gretel', 'Rapunzel', 'Cinderella', 'Goldilocks'),
      c('By the fireplace', 'Log', 'Ember', 'Poker', 'Mantel'),
      w('sound', 'Sound like pronouns', 'Wii', 'Hymn', 'Hour', 'Ewe'),
    ],
    why: [
      { tile: 'Wii', note: 'From 2006, but iPod, Crocs, Heelys and Webkinz are four. Wii sounds like "we", and Hymn, Hour and Ewe need it.' },
      { tile: 'Cinderella', note: 'Named for the cinders by the fire, but Log, Ember, Poker and Mantel are four. She is a fairy tale character.' },
      { tile: 'Hour', note: 'Sounds like "our". Hymn sounds like "him" and Ewe like "you".' },
    ],
  },
  // 28
  {
    groups: [
      c('Vegetables', 'Carrot', 'Celery', 'Turnip', 'Radish'),
      c('Racket sports', 'Tennis', 'Squash', 'Badminton', 'Pickleball'),
      c('Ways to swim', 'Crawl', 'Butterfly', 'Backstroke', 'Breaststroke'),
      w('compound', '___ ring', 'Onion', 'Key', 'Boxing', 'Wedding'),
    ],
    why: [
      { tile: 'Squash', note: 'A vegetable, but Carrot, Celery, Turnip and Radish are four. Tennis, Badminton and Pickleball need Squash.' },
      { tile: 'Onion', note: 'A vegetable too, but the vegetables are full. Onion ring goes with key, boxing and wedding ring.' },
      { tile: 'Boxing', note: 'A sport, but not played with a racket. Boxing ring.' },
    ],
  },
  // 29
  {
    groups: [
      c('Pasta', 'Penne', 'Rotini', 'Orzo', 'Linguine'),
      c('Colors', 'Teal', 'Lilac', 'Coral', 'Indigo'),
      w('compound', '___house', 'Green', 'Light', 'Doll', 'Court'),
      w('hidden', "Start with a boy's name", 'Tomato', 'Jackal', 'Benefit', 'Bobsled'),
    ],
    why: [
      { tile: 'Green', note: 'A color, but Teal, Lilac, Coral and Indigo are four. Greenhouse needs it.' },
      { tile: 'Coral', note: 'Also a reef, but no reef group. It is a color.' },
      { tile: 'Tomato', note: 'Looks like food, but there is no food group. It starts with Tom.' },
    ],
  },
  // 30
  {
    groups: [
      c('Crunchy snacks', 'Cracker', 'Pretzel', 'Popcorn', 'Cheez-Its'),
      c('Desserts', 'Brownie', 'Donut', 'Pudding', 'Cupcake'),
      c('Computer words', 'Cookie', 'Spam', 'Cloud', 'Virus'),
      w('sound', 'Foods that sound like another word', 'Flour', 'Beet', 'Thyme', 'Pear'),
    ],
    why: [
      { tile: 'Cookie', note: 'A dessert and often a crunchy snack, but the desserts and snacks are full. Cookie is also a small file in a web browser.' },
      { tile: 'Spam', note: 'A food, but also junk email. Computer words need it.' },
      { tile: 'Beet', note: 'Sounds like "beat". Flour, Thyme and Pear also sound like flower, time and pair.' },
    ],
  },
];

/** Puzzle number (1 for the first day) to puzzle. Past the end it starts over. */
export function puzzleFor(number: number): Puzzle {
  const index = (Math.max(1, Math.floor(number)) - 1) % PUZZLES.length;
  return PUZZLES[index];
}
