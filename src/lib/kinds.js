// Each kind of work borrows a picture from its own room in the 3D house: [name, picture, words that match].
export const KINDS = [['Camera', 'camera', /camera|photo|videograph|drone|production/i], ['Design', 'design', /design|thumbnail|graphic/i], ['Writing', 'writing', /writ|script/i], ['Web', 'web', /web|app|develop/i], ['Video editing', 'video', /./]];
export const kindOf = (words) => KINDS.find(([, , test]) => test.test(words || '')) || KINDS.at(-1);
