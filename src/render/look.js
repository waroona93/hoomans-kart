// The Breed Blocks look: flat gouache, chalky edges, paper grain, and a world
// whose colours are all lifted off the tiles themselves.

// colours measured on the tiles
export const TILE = {
  sky: '#70c4f8', royal: '#0857df', lavender: '#b29eed', pink: '#fb7aa7', coral: '#fda685', forest: '#1c572f', olive: '#778b61', teal: '#138e7a',
  ink: '#2a2c33', cream: '#f4e1be', white: '#f7f3ea', indie: '#da9435', bib: '#f5ebd6', tan: '#e4a34b', ginger: '#f88515', stripe: '#d75f1a', brown: '#63301d', slate: '#686f7c',
};
const T = TILE;
// plain modelling colours -> tile colours
const PAINT = {
  // coats
  '#dfb573': T.indie, '#c9985a': '#cf8a30', '#e6bf80': T.indie, '#f3e8d6': T.bib,
  '#e08c3e': T.ginger, '#b8601f': T.stripe, '#f6e6cf': T.ginger,
  '#c67238': '#31343d', '#a4562a': T.tan, '#a4562b': '#31343d', '#d98f55': T.tan,
  // milk crate, office chair, skateboards
  '#2c68ad': T.royal, '#3a7ac2': '#1f6cf0', '#1b4275': '#0641b4', '#3f78bb': T.royal, '#f8f6f0': T.white, '#cfd9e2': '#dfe8f2',
  '#46484d': '#34363f', '#5a5d63': '#454854', '#2d2e31': T.ink, '#74787f': '#868da0', '#5f636a': T.slate, '#b9bdc0': '#b9bfcc', '#7c3b36': T.pink, '#9aa7ad': T.sky,
  '#3a393b': T.pink, '#33586f': T.lavender, '#b4483a': T.lavender, '#d3a56a': T.cream, '#efe9db': T.lavender, '#e6d9bd': T.white, '#a79b83': T.slate, '#c3c7ca': '#b9bfcc',
  '#2f2e30': T.ink, '#e9e5da': T.white, '#77797c': T.slate, '#8d9296': T.slate,
  // the lane
  '#c3b8a6': '#ecd9b6', '#b9ae9c': '#e6d1ab', '#cfc6b6': T.cream, '#a89f90': '#d5c09a', '#e6e1d6': T.white, '#4a4846': T.ink, '#cbc8c0': T.white,
  '#8b9170': '#7f9468', '#a09b7c': '#879b70', '#e8e4da': T.white, '#4a4948': T.ink, '#e9e4d8': T.white, '#504e4c': T.ink,
  // planting: the two dull greens on the tiles, nothing near the tennis ball
  '#7f8c62': '#4c7a4c', '#8a9569': '#5a8656', '#6d7c58': '#2f6a40', '#4d5b45': T.forest, '#8f9b6e': '#5a8656', '#8c976c': '#5a8656', '#7b6857': T.brown, '#a89a86': '#a3705a', '#998b77': '#956350', '#c9bfae': T.white, '#6b5a49': T.brown, '#b06c4c': T.stripe, '#5a4a3c': T.brown,
  // banner, lamp
  '#f4f0e6': T.white, '#ebe6da': T.white, '#b99b6b': T.tan, '#8f744b': '#b97a30', '#54575a': T.ink,
  // hoomans, cow
  '#3a3a3d': T.ink, '#a99f8c': '#8e95a8', '#59606a': T.royal, '#6d7f8c': T.teal, '#8c8577': '#4b4f60', '#e6bb98': '#d99a6c', '#2d2421': T.ink, '#3a2d26': T.ink, '#a03f35': '#d3202a', '#2f2420': T.ink,
  '#ece4d5': T.white, '#8a5f42': T.brown, '#cfc3b0': '#e9dcc0', '#4a403a': T.ink, '#d9b3a0': '#f2928d', '#6e6258': T.slate, '#2a211d': T.ink,
};
// paint: the modelling colours, swapped for tile colours. lift: how little the painted shade darkens. claws: the three scratched toes
export const LOOK = { paint: PAINT, lift: .72, claws: T.cream };
