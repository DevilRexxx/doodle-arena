// Every line the character can speak. Kept in its own module so both the
// runtime (voice.js) and the offline MP3 generator (scripts/gen-voice.mjs)
// use exactly the same text. If you add a line here, re-run the generator so
// a matching recorded clip exists.

export const QUICK_CHAT_LINES = {
  'Nice Shot!': ['Nice shot.', 'Great shot.', 'That was a clean hit.'],
  'Follow Me!': ['Follow me.', 'On me.', 'Stick with me.'],
  'Need Backup!': ['I need backup.', 'Requesting backup.', 'I could use some backup.'],
  'Watch Out!': ['Watch out.', 'Enemy contact. Watch out.', 'Be careful out there.'],
  'Enemy Spotted!': ['Enemy spotted.', 'Contact. Enemy spotted.', 'I see an enemy.'],
  'Defend!': ['Defend the position.', 'Hold this position.', 'Dig in and defend.'],
  'Push!': ['Push forward.', 'Move up. Push.', "Let's push."],
  'Cover Me!': ['Cover me.', 'I need covering fire.', 'Give me some cover.'],
  'On My Way!': ['On my way.', 'Moving to you.', "I'll be right there."],
  'Regroup!': ['Regroup.', 'Everyone regroup.', 'Rally on me.'],
  'Need Medic!': ['I need a medic.', 'Medic.', 'I need medical help.'],
  'Thanks!': ['Thanks.', 'I appreciate it.', 'Thank you.'],
  'Sorry!': ['Sorry.', 'My bad.', 'That was my fault.'],
  'Good Luck!': ['Good luck.', 'Good luck out there.', 'Best of luck.'],
  'GG!': ['Good game.', 'Good game. Well played.', 'Good game, everyone.'],
};

export const EVENT_LINES = {
  matchStart: {
    deathmatch: ["Let's move out.", "Weapons hot. Let's go.", 'Time to fight.'],
    tdm: ['Move out, team.', 'Stick together.', "Let's take them down."],
    gungame: ["Let's climb the ladder.", 'One kill at a time.', 'Time to upgrade.'],
    survival: ['Here they come.', 'Hold the line.', 'Dig in and fight.'],
    domination: ['Take the zones.', 'Secure those points.', 'Push for the objectives.'],
    ctf: ['Grab the flag.', 'Protect our flag.', 'Move on the objective.'],
    default: ["Let's move out.", 'Weapons hot.', 'Ready for action.'],
  },
  kill: ['Target down.', 'Enemy eliminated.', 'One down.', 'Got him.', 'Enemy down.'],
  multiKill: ["I'm on a roll.", 'Keep them coming.', 'Too easy.'],
  death: ["I'm hit. I'm going down.", 'Man down.', 'I need a medic.'],
  respawn: ['Back in the fight.', "I'm up. I'm up.", 'Ready to go.'],
  lowHp: ["I'm hit.", 'Taking heavy fire.', 'I need medical.'],
  victory: ['Mission accomplished.', 'Victory is ours.', 'Enemy defeated.'],
  defeat: ['We lost this one.', 'Fall back and regroup.', 'We will get them next time.'],
};

export const TEST_LINE = 'All units, move out. Stay sharp, and watch your corners.';

export function allVoiceLines() {
  const set = new Set([TEST_LINE]);
  for (const list of Object.values(QUICK_CHAT_LINES)) {
    for (const line of list) set.add(line);
  }
  for (const value of Object.values(EVENT_LINES)) {
    if (Array.isArray(value)) {
      for (const line of value) set.add(line);
    } else {
      for (const list of Object.values(value)) {
        for (const line of list) set.add(line);
      }
    }
  }
  return [...set];
}
