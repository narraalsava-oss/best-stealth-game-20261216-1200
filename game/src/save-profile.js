// Persistent burglar profile: coins, mission stars, stolen relics and gadget
// levels. Stored in localStorage when the browser allows it; screenshot
// states inject their own profile and never touch the save.

export function freshProfile() {
  return {
    coins: 120,
    unlocked: 1,               // missions 1..unlocked are playable
    stars: [0, 0, 0, 0, 0, 0], // 3 per mission, 18 in total
    relics: [],                // ids of the 18 relics already stolen
    gadgets: {},               // gadget id -> level owned (0..3)
    decoys: 5,
    bestGhost: ['', '', '', '', '', ''],
  };
}

const KEY = 'velvet-hour-profile-v1';

export function loadProfile() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return freshProfile();
    const parsed = JSON.parse(raw);
    return Object.assign(freshProfile(), parsed);
  } catch (err) {
    return freshProfile();
  }
}

export function saveProfile(profile) {
  try {
    localStorage.setItem(KEY, JSON.stringify(profile));
  } catch (err) {
    // Private mode or a file:// page: the heist still plays, unsaved.
  }
}

export function totalStars(profile) {
  return profile.stars.reduce((sum, n) => sum + n, 0);
}
