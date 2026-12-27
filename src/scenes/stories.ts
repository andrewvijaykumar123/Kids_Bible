import type { ActorSpec, PropSpec, Shot, Vec3 } from "@/world/types";

const cam = (at: Vec3, look: Vec3 = [0, 1, 0]) => ({ at, look });
const who = (id: string, at: Vec3, extra: Partial<ActorSpec> = {}): ActorSpec => ({ id, at, ...extra });
const thing = (kind: PropSpec["kind"], at: Vec3, extra: Partial<PropSpec> = {}): PropSpec => ({ kind, at, ...extra });

const flock = (z = 0): PropSpec[] =>
  [[-2.6, 0.4], [-1.4, -1], [1.3, -0.4], [2.6, 0.8], [0.4, 1.4]].map(([x, dz], i) =>
    thing("sheep", [x, 0, z + dz], { turn: i * 1.3 }),
  );
const disciples = (pose: ActorSpec["pose"]): ActorSpec[] => [
  who("peter", [-1.2, 0.35, 0.1], { pose, turn: 0.8 }),
  who("disciple-a", [1.3, 0.35, 0.2], { pose, turn: -0.9 }),
  who("disciple-b", [2.1, 0.35, -0.1], { pose, turn: -1.2 }),
];
const armies = (x: number): ActorSpec[] =>
  [0, 1, 2, 3].map((i) => who("soldier", [x + (i % 2) * 0.7, 0, -3 - i * 0.9], { turn: x > 0 ? -1.2 : 1.2, scale: 0.9 }));

const creation: Shot[] = [
  { key: "dark", ref: "Genesis 1:1–2", description: "Darkness over deep water.", sky: "void", ground: "sea", camera: cam([0, 2.5, 11]), sound: "night" },
  { key: "light", ref: "Genesis 1:3–5", description: "Light breaks over the water.", sky: "dawn", ground: "sea", camera: cam([0, 3, 11], [0, 2, 0]), props: [thing("sun", [0, 2.2, -12])], effects: ["motes"], sound: "wind",
    touch: { label: "Let there be light", after: { sky: "day" } } },
  { key: "land", ref: "Genesis 1:9–13", description: "Green land rises and trees grow.", sky: "day", ground: "hills", camera: cam([4, 4, 11]), props: [thing("tree", [-3, 0, -1]), thing("tree", [3, 0, -3], { scale: 1.3 }), thing("palm", [1, 0, -2]), thing("flowers", [0, 0, 1])], sound: "wind" },
  { key: "lights", ref: "Genesis 1:14–19", description: "The sun, moon and stars fill the sky.", sky: "night", ground: "hills", camera: cam([0, 2, 10], [0, 4, 0]), props: [thing("moon", [3, 6, -12])], effects: ["stars"], sound: "night" },
  { key: "creatures", ref: "Genesis 1:20–25", description: "Birds, fish and animals appear.", sky: "day", ground: "garden", camera: cam([-4, 3, 10]), props: [thing("bird", [-1, 4, -2]), thing("bird", [2, 4.8, -3]), thing("fish", [3.4, 0.3, 1]), thing("lion", [-2.4, 0, 0], { turn: 0.6 }), thing("sheep", [1, 0, 0]), thing("tree", [-5, 0, -4]), thing("flowers", [0, 0, 2])], sound: "wind" },
  { key: "people", ref: "Genesis 1:26–31", description: "Two people, seen from behind, look over a very good world at sunrise.", sky: "dawn", ground: "garden", camera: cam([0, 2.6, 8], [0, 1.6, -4]), props: [thing("sun", [0, 3, -14]), thing("tree", [-4, 0, -3]), thing("palm", [4, 0, -3]), thing("flowers", [1.5, 0, 0]), thing("flowers", [-1.5, 0, -1])], actors: [who("adam", [-0.5, 0, 0], { turn: 3.14 }), who("eve", [0.5, 0, 0], { turn: 3.14 })], effects: ["motes"], sound: "wind" },
];

const david: Shot[] = [
  { key: "valley", ref: "1 Samuel 17:1–3", description: "Two armies face each other across a valley.", sky: "day", ground: "valley", camera: cam([0, 6, 14]), actors: [...armies(-6), ...armies(5.3)], props: [thing("tent", [-7, 0, -6]), thing("tent", [7, 0, -6])], sound: "wind" },
  { key: "goliath", ref: "1 Samuel 17:4–11", description: "Goliath stands very tall and shouts.", sky: "dusk", ground: "valley", camera: cam([-1.5, 1, 7], [0.5, 2.2, 0]), actors: [who("goliath", [1, 0, 0], { scale: 1.9, pose: "raise", turn: -0.4 })], sound: "wind" },
  { key: "armour", ref: "1 Samuel 17:38–39", description: "David puts aside the king's heavy armour.", sky: "day", ground: "valley", camera: cam([1, 2.2, 6]), actors: [who("saul", [-1.2, 0, 0], { turn: 1 }), who("david", [0.8, 0, 0], { scale: 0.85, turn: -1 })], props: [thing("tent", [-3, 0, -3])], sound: "wind" },
  { key: "stones", ref: "1 Samuel 17:40", description: "David picks five smooth stones from a stream.", sky: "day", ground: "valley", camera: cam([0, 2.4, 5], [0, 0.5, 0]), actors: [who("david", [-0.7, 0, 0], { scale: 0.85, pose: "kneel", turn: 1.3 })], props: [thing("stream", [0, 0.02, 0.4]), thing("stones", [0.5, 0.1, 0.5])], sound: "waves",
    touch: { label: "Pick up five stones", after: { props: [thing("stream", [0, 0.02, 0.4])] } } },
  { key: "run", ref: "1 Samuel 17:48", description: "David runs towards the giant.", sky: "day", ground: "valley", camera: cam([-6, 2.5, 8], [0, 1.5, 0]), actors: [who("david", [-2.5, 0, 0], { scale: 0.85, pose: "run", turn: 1.57 }), who("goliath", [3.5, 0, 0], { scale: 1.9, turn: -1.57 })], sound: "wind" },
  { key: "victory", ref: "1 Samuel 17:49–50", description: "Seen from far away, the giant has fallen and Israel cheers.", sky: "dawn", ground: "valley", camera: cam([0, 7, 16]), actors: [who("david", [-1, 0, 0], { scale: 0.85, pose: "raise" }), ...armies(-5).map((a) => ({ ...a, pose: "raise" as const }))], props: [thing("sun", [0, 3, -16])], effects: ["motes"], sound: "wind" },
];

const boat = thing("boat", [0, 0, 0]);
const storm: Shot[] = [
  { key: "depart", ref: "Mark 4:35–36", description: "A boat leaves the shore at sunset.", sky: "dusk", ground: "sea", camera: cam([6, 3.5, 9]), props: [boat, thing("sun", [-4, 2, -16])], actors: [who("jesus", [0, 0.35, -0.2], { turn: 3.14 }), ...disciples("sit")], sound: "waves" },
  { key: "asleep", ref: "Mark 4:38", description: "Jesus sleeps at the back of the boat.", sky: "night", ground: "sea", camera: cam([2, 3, 6], [0, 0.6, 0]), props: [boat, thing("lantern", [-1.8, 0.8, 0])], actors: [who("jesus", [0.3, 0.55, 0], { pose: "lie" }), ...disciples("sit")], effects: ["stars"], sound: "waves" },
  { key: "storm", ref: "Mark 4:37", description: "A wild storm throws the boat about and water splashes in.", sky: "storm", ground: "sea", camera: cam([-5, 3, 8]), props: [boat], actors: [who("jesus", [0.3, 0.55, 0], { pose: "lie" }), ...disciples("raise")], effects: ["rain", "lightning"], sound: "storm" },
  { key: "peace", ref: "Mark 4:39", description: "Jesus stands, seen from behind, and speaks to the wind.", sky: "storm", ground: "sea", camera: cam([0, 3, 7], [0, 1.4, -2]), props: [boat], actors: [who("jesus", [0, 0.35, 0], { pose: "raise", turn: 3.14 }), ...disciples("kneel")], effects: ["rain"], sound: "storm",
    touch: { label: "Peace! Be still!", after: { sky: "night", effects: ["stars"], sound: "night" } } },
  { key: "calm", ref: "Mark 4:39", description: "The water is flat and calm under the stars.", sky: "night", ground: "sea", camera: cam([7, 3, 9]), props: [boat, thing("moon", [-5, 6, -14])], actors: [who("jesus", [0, 0.35, -0.2], { turn: 3.14 }), ...disciples("stand")], effects: ["stars"], sound: "night" },
  { key: "wonder", ref: "Mark 4:40–41", description: "The friends wonder who Jesus is.", sky: "dawn", ground: "sea", camera: cam([-3, 2.5, 6]), props: [boat, thing("sun", [3, 2, -16])], actors: [who("jesus", [0.2, 0.35, -0.4], { pose: "sit", turn: 3.14 }), ...disciples("kneel")], effects: ["motes"], sound: "waves" },
];

const hurt = who("traveller", [0, 0.2, 0.6], { pose: "lie" });
const rocks = [thing("rock", [-4, 0, -2], { scale: 1.5 }), thing("rock", [4, 0, -3], { scale: 2 }), thing("rock", [3, 0, 2])];
const neighbour: Shot[] = [
  { key: "road", ref: "Luke 10:30", description: "A traveller walks a rocky road.", sky: "day", ground: "road", camera: cam([3, 2.5, 8]), props: rocks, actors: [who("traveller", [-1, 0, 0], { pose: "walk", turn: 1.57 })], sound: "wind" },
  { key: "left", ref: "Luke 10:30", description: "The traveller lies hurt beside the road.", sky: "dusk", ground: "road", camera: cam([2, 3, 6], [0, 0.4, 0]), props: rocks, actors: [hurt], sound: "wind" },
  { key: "pass", ref: "Luke 10:31–32", description: "A priest and another man walk past.", sky: "dusk", ground: "road", camera: cam([-3, 2.5, 8]), props: rocks, actors: [hurt, who("priest", [-1.5, 0, -1.8], { pose: "walk", turn: -1.57 }), who("levite", [2.4, 0, -1.8], { pose: "walk", turn: -1.57 })], sound: "wind" },
  { key: "stop", ref: "Luke 10:33–34", description: "A Samaritan kneels to help.", sky: "dusk", ground: "road", camera: cam([1.5, 2, 5], [0, 0.6, 0]), props: [...rocks, thing("donkey", [-2.2, 0, 0], { turn: 1 })], actors: [hurt, who("samaritan", [0.9, 0, 0.2], { pose: "kneel", turn: -1.4 })], sound: "wind",
    touch: { label: "Offer water and a bandage", after: { sky: "dawn", effects: ["motes"] } } },
  { key: "ride", ref: "Luke 10:34", description: "The Samaritan leads the donkey to an inn.", sky: "night", ground: "road", camera: cam([4, 3, 8]), props: [thing("donkey", [0, 0, 0], { turn: 1.57 }), thing("house", [6, 0, -4]), ...rocks], actors: [who("traveller", [0, 0.75, 0], { pose: "sit", turn: 1.57 }), who("samaritan", [1.6, 0, 0], { pose: "walk", turn: 1.57 })], effects: ["stars"], sound: "night" },
  { key: "inn", ref: "Luke 10:35–37", description: "By lamplight the Samaritan pays the innkeeper to care for the man.", sky: "night", ground: "road", camera: cam([0, 2.2, 6]), props: [thing("house", [0, 0, -3], { scale: 1.3 }), thing("lantern", [1.6, 1, -0.6]), thing("campfire", [-2.4, 0, 0])], actors: [who("samaritan", [-0.6, 0, 0], { turn: 1.2 }), who("innkeeper", [0.8, 0, 0], { turn: -1.2 })], effects: ["stars"], sound: "fire" },
];

const shepherd = (at: Vec3, extra: Partial<ActorSpec> = {}) => who("shepherd", at, extra);
const sheepStory: Shot[] = [
  { key: "hills", ref: "Psalm 23:1–2", description: "A shepherd rests with the flock on green hills.", sky: "day", ground: "hills", camera: cam([3, 3.5, 9]), props: [...flock(), thing("tree", [-4, 0, -3]), thing("stream", [0, 0.02, 3])], actors: [shepherd([0, 0, -1])], sound: "wind" },
  { key: "names", ref: "John 10:3–4", description: "The shepherd calls each sheep by name.", sky: "day", ground: "hills", camera: cam([-2, 2, 6]), props: flock(), actors: [shepherd([0, 0, -0.6], { pose: "raise" })], sound: "wind" },
  { key: "missing", ref: "John 10:11–14", description: "Evening comes and one sheep is missing.", sky: "dusk", ground: "valley", camera: cam([4, 4, 10]), props: [...flock().slice(0, 4), thing("rock", [5, 0, -4], { scale: 2 })], actors: [shepherd([1, 0, 0], { pose: "walk", turn: 1.8 })], sound: "wind" },
  { key: "valley", ref: "Psalm 23:4", description: "The shepherd walks through a dark valley with a lamp.", sky: "night", ground: "valley", camera: cam([-2, 2.5, 7]), props: [thing("rock", [-3.5, 0, -2], { scale: 2.6 }), thing("rock", [3.5, 0, -2], { scale: 3 }), thing("lantern", [0.6, 1.1, 0]), thing("sheep", [3, 0, -5], { scale: 0.8 })], actors: [shepherd([0, 0, 0], { pose: "walk", turn: 2.4 })], effects: ["stars"], sound: "night",
    touch: { label: "Follow the voice", after: { camera: cam([1.5, 2, 3], [3, 0.5, -5]) } } },
  { key: "found", ref: "Psalm 23:3", description: "The lost sheep is found.", sky: "dawn", ground: "hills", camera: cam([1.5, 1.8, 4.5], [0, 0.8, 0]), props: [thing("sheep", [0.6, 0, 0.3]), thing("flowers", [-1, 0, 1])], actors: [shepherd([-0.4, 0, 0], { pose: "kneel", turn: 1.4 })], effects: ["motes"], sound: "wind" },
  { key: "home", ref: "John 10:14–15", description: "The whole flock is home at dusk.", sky: "dusk", ground: "hills", camera: cam([0, 3.5, 9]), props: [...flock(), thing("campfire", [2, 0, -2]), thing("tent", [-4, 0, -4])], actors: [shepherd([0.8, 0, -1.6], { pose: "sit" })], sound: "fire" },
];

const tomb = thing("tomb", [2, 0, -3]);
const shut = thing("boulder", [2, 0, -1.5]);
const rolled = thing("boulder", [4.6, 0, -1.6]);
const women = (pose: ActorSpec["pose"], x = -1.6): ActorSpec[] => [
  who("mary-magdalene", [x, 0, 0.6], { pose, turn: 2.2 }),
  who("joanna", [x - 0.8, 0, 1], { pose, turn: 2.2 }),
];
const garden = [thing("tree", [-4, 0, -3]), thing("flowers", [-2, 0, -1]), thing("flowers", [4, 0, 1]), thing("palm", [6, 0, -4])];
const easter: Shot[] = [
  { key: "garden", ref: "Luke 24:1", description: "Women walk to the tomb at first light.", sky: "night", ground: "garden", camera: cam([-3, 3, 9]), props: [tomb, shut, ...garden], actors: women("walk", -3), effects: ["stars"], sound: "night",
    touch: { label: "Follow the path", after: { camera: cam([0, 2.4, 6.5], [1.5, 1, -2]) } } },
  { key: "rolled", ref: "Luke 24:2–3", description: "The stone has been rolled away.", sky: "dawn", ground: "garden", camera: cam([0, 2.5, 6], [2, 1, -3]), props: [tomb, rolled, ...garden], actors: women("stand"), sound: "wind" },
  { key: "angels", ref: "Luke 24:4–7", description: "Two shining messengers say that Jesus is risen.", sky: "dawn", ground: "garden", camera: cam([-2, 2, 6], [1, 1.2, -1]), props: [tomb, rolled, ...garden], actors: [who("angel", [1.2, 0, -1], { glow: true, turn: -0.6 }), who("angel", [2.8, 0, -1], { glow: true, turn: -0.9 }), ...women("kneel")], effects: ["motes"], sound: "wind" },
  { key: "run", ref: "Luke 24:8–10", description: "The women run to tell the others.", sky: "day", ground: "garden", camera: cam([5, 3, 8]), props: [tomb, rolled, ...garden], actors: women("run", -3), sound: "wind" },
  { key: "name", ref: "John 20:14–16", description: "In the garden, a figure in warm light says Mary's name.", sky: "dawn", ground: "garden", camera: cam([-2.4, 2, 4.5], [0.6, 1.2, -0.5]), props: [thing("sun", [6, 3, -14]), ...garden], actors: [who("mary-magdalene", [-0.8, 0, 0.6], { pose: "kneel", turn: 2 }), who("jesus", [1, 0, -0.6], { glow: true, turn: -0.8 })], effects: ["motes"], sound: "wind" },
  { key: "sunrise", ref: "John 20:18", description: "The sun rises over a changed world.", sky: "dawn", ground: "hills", camera: cam([0, 3, 10], [0, 2.4, -4]), props: [thing("sun", [0, 2.6, -14]), ...garden], actors: women("raise", -0.5), effects: ["motes"], sound: "wind" },
];

export const STORY_SHOTS: Record<string, Shot[]> = {
  "the-world-god-made": creation,
  "david-and-the-giant": david,
  "jesus-calms-the-storm": storm,
  "the-good-neighbour": neighbour,
  "the-good-shepherd": sheepStory,
  "the-first-easter": easter,
};
