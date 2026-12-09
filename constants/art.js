// Artwork rendered by scripts/generate-art.py (philosophy: assets/art/ART.md).
// Heroes open each tab; portraits stand for each conversation partner.

export const ART = {
  trainer:    require('../assets/art/hero-trainer.jpg'),
  learn:      require('../assets/art/hero-learn.jpg'),
  challenges: require('../assets/art/hero-challenges.jpg'),
  profile:    require('../assets/art/hero-profile.jpg'),
};

// Keyed by scenario id, so a saved session finds its partner's face.
export const PORTRAITS = {
  job_interview: require('../assets/art/speaker-marcus.png'),
  networking:    require('../assets/art/speaker-dana.png'),
  small_talk:    require('../assets/art/speaker-alex.png'),
  new_friends:   require('../assets/art/speaker-sam.png'),
  difficult:     require('../assets/art/speaker-chris.png'),
};
