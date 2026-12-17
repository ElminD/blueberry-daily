// The themes for Treat Trail, in play order (easy early, a little harder later).
// big:  the Big Treat, a word or phrase that names the theme. Spaces are only for display.
// pool: fair, recognizable words for the theme. The generator picks 6 to 8 of them so that
//       the pick plus the Big Treat add up to exactly 48 letters.
// hint: a playful line that does not say the theme outright.
// No word is used twice across the whole set (generate.mjs checks).

export const THEMES = [
  {
    theme: 'Breakfast',
    big: 'BREAKFAST',
    hint: 'Rise and shine, the griddle is hot.',
    pool: 'PANCAKE WAFFLE BACON CEREAL TOAST OMELET BAGEL MUFFIN SYRUP GRANOLA OATMEAL YOGURT',
  },
  {
    theme: 'Weather',
    big: 'WEATHER',
    hint: 'Peek out the window before you leave.',
    pool: 'THUNDER SUNSHINE BLIZZARD DRIZZLE BREEZE CLOUD RAINBOW HURRICANE TORNADO LIGHTNING SLEET FROST',
  },
  {
    theme: 'Barnyard animals',
    big: 'BARNYARD',
    hint: 'E-I-E-I-O!',
    pool: 'HORSE CHICKEN TURKEY DONKEY SHEEP GOAT ROOSTER PIGLET GOOSE DUCK LLAMA',
  },
  {
    theme: 'Ice cream',
    big: 'ICE CREAM',
    hint: 'Scoops, sprinkles, and a summer sidewalk.',
    pool: 'VANILLA CHOCOLATE STRAWBERRY MINT MANGO PEACH PISTACHIO CARAMEL BUTTERSCOTCH COCONUT',
  },
  {
    theme: 'Pizza toppings',
    big: 'PIZZA TOPPINGS',
    hint: 'Whatever you pile on the dough.',
    pool: 'PEPPERONI SAUSAGE ONION OLIVES BASIL HAM MUSHROOM PEPPERS PINEAPPLE SPINACH ANCHOVY',
  },
  {
    theme: 'Kitchen tools',
    big: 'KITCHEN',
    hint: 'Clank, whir, and clatter in the busiest room.',
    pool: 'SPATULA WHISK LADLE BLENDER TOASTER OVEN GRATER TONGS SKILLET COLANDER PEELER',
  },
  {
    // Not the planets: a short closed list the grid cannot hold whole feels like a mistake.
    theme: 'Winter',
    big: 'WINTER',
    hint: 'Bundle up. School might be canceled.',
    pool: 'SLED MITTENS SNOWMAN ICICLE COCOA IGLOO SKATES PARKA SHOVEL EARMUFFS FIREPLACE',
  },
  {
    theme: 'Birthday party',
    big: 'BIRTHDAY',
    hint: 'Make a wish, then blow.',
    pool: 'CAKE BALLOON CANDLES PRESENTS CONFETTI PARTY WISHES SPRINKLES BANNER GAMES',
  },
  {
    theme: 'Ocean life',
    big: 'OCEAN LIFE',
    hint: 'Splash! Dive in and say hello.',
    pool: 'DOLPHIN OCTOPUS STARFISH SHARK TURTLE WHALE SQUID LOBSTER SEAHORSE JELLYFISH CRAB',
  },
  {
    theme: 'Cats',
    big: 'KITTY CAT',
    hint: 'Nine lives and a very strong opinion about breakfast.',
    pool: 'WHISKERS PURR POUNCE CATNIP CLAWS TAIL SCRATCH KNEAD HISS KITTEN',
  },
  {
    theme: 'Fruit',
    big: 'FRUIT BOWL',
    hint: 'Keep the doctor away, one a day.',
    pool: 'APPLE BANANA CHERRY GRAPES MELON LEMON ORANGE KIWI PAPAYA APRICOT',
  },
  {
    theme: 'Orchestra',
    big: 'ORCHESTRA',
    hint: 'Listen to everyone tune up at once.',
    pool: 'VIOLIN TRUMPET CELLO FLUTE TUBA CLARINET HARP OBOE TROMBONE PIANO BASSOON',
  },
  {
    theme: 'Sports',
    big: 'SPORTS',
    hint: 'Pick a team, lace up, and give it a go.',
    pool: 'BASEBALL SOCCER TENNIS CRICKET RUGBY BOWLING VOLLEYBALL BASKETBALL HOCKEY GOLF SOFTBALL',
  },
  {
    theme: 'Midwest states',
    big: 'MIDWEST',
    hint: 'Fly over, then stay for the corn.',
    pool: 'IOWA KANSAS INDIANA NEBRASKA MICHIGAN ILLINOIS OHIO MISSOURI MINNESOTA WISCONSIN',
  },
  {
    theme: 'Autumn',
    big: 'AUTUMN',
    hint: 'Crunch, crunch under your boots.',
    pool: 'PUMPKIN SCARECROW HARVEST CIDER ACORN LEAVES SWEATER BONFIRE COCOA',
  },
  {
    theme: 'Dog breeds',
    big: 'DOG BREEDS',
    hint: 'Wag, wag, wag, and a very good boy.',
    pool: 'POODLE BEAGLE BOXER COLLIE HUSKY DACHSHUND CORGI LABRADOR SPANIEL BULLDOG',
  },
  {
    theme: 'Camping',
    big: 'CAMPSITE',
    hint: 'Sleep under the stars and burn the s\'mores.',
    pool: 'TENT LANTERN MARSHMALLOW CAMPFIRE BACKPACK COMPASS FLASHLIGHT HIKING CANOE',
  },
  {
    theme: 'Trees',
    big: 'FOREST',
    hint: 'Rooted to the spot.',
    pool: 'MAPLE BIRCH WILLOW CEDAR ASPEN HICKORY SPRUCE CHESTNUT WALNUT',
  },
  {
    theme: 'Clothes',
    big: 'WARDROBE',
    hint: 'What will you put on today?',
    pool: 'SCARF JACKET DENIM BLOUSE SKIRT BOOTS SANDALS DRESS TROUSERS COAT GLOVES',
  },
  {
    theme: 'Gemstones',
    big: 'GEMSTONES',
    hint: 'Sparkly things in a velvet box.',
    pool: 'RUBY EMERALD SAPPHIRE DIAMOND OPAL TOPAZ GARNET AMETHYST PEARL JADE TURQUOISE',
  },
  {
    theme: 'Desserts',
    big: 'SWEET TOOTH',
    hint: 'Save room. You know you will.',
    pool: 'CUPCAKE BROWNIE COOKIE PUDDING CUSTARD SORBET TRUFFLE ECLAIR FUDGE',
  },
  {
    theme: 'Game show',
    big: 'GAME SHOW',
    hint: 'Ding, ding, ding, you win!',
    pool: 'BUZZER PRIZE CONTESTANT WHEEL JACKPOT HOST AUDIENCE PODIUM',
  },
  {
    theme: 'Cheese',
    big: 'CHEESEBOARD',
    hint: 'Say it for the camera, everybody!',
    pool: 'CHEDDAR GOUDA BRIE SWISS FETA MOZZARELLA PARMESAN MUENSTER GRUYERE',
  },
  {
    theme: 'Vet clinic',
    big: 'VET VISIT',
    hint: 'A squeaky ride in a box, and a treat at the end.',
    pool: 'CARRIER LEASH VACCINE BANDAGE CHECKUP TREATS SYRINGE STETHOSCOPE SCALE',
  },
  {
    theme: 'Outer space',
    big: 'OUTER SPACE',
    hint: 'Three, two, one, blast off!',
    pool: 'ROCKET GALAXY COMET METEOR ORBIT NEBULA ECLIPSE TELESCOPE SATELLITE ASTEROID ASTRONAUT',
  },
  {
    theme: 'Gardening',
    big: 'GARDENING',
    hint: 'Grow, baby, grow.',
    pool: 'TROWEL SEEDS SHOVEL COMPOST SPROUT WEEDS HOSE RAKE BLOSSOM FLOWERS',
  },
  {
    theme: 'State fair',
    big: 'STATE FAIR',
    hint: 'Everything tastes better fried on a stick.',
    pool: 'LEMONADE MIDWAY CAROUSEL RIBBON TRACTOR LIVESTOCK RIDES PIGS POPCORN',
  },
  {
    theme: 'Reality TV',
    big: 'REALITY TV',
    hint: 'The cameras are always rolling.',
    pool: 'AUDITION CHALLENGE MAKEOVER DRAMA FINALE CASTING HOUSEMATES DATING ALLIANCE RECAP SEASON',
  },
  {
    theme: 'Music styles',
    big: 'GENRES',
    hint: 'Same radio, different mood.',
    pool: 'JAZZ BLUES COUNTRY CLASSICAL REGGAE FOLK DISCO PUNK GOSPEL OPERA',
  },
  {
    theme: 'Science lab',
    big: 'LABORATORY',
    hint: 'Safety first, then wild ideas.',
    pool: 'BEAKER MICROSCOPE GOGGLES FLASK PIPETTE BURNER EXPERIMENT SAMPLE CHEMICAL',
  },
];
