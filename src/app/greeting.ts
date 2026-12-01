// The Birthday Greeting's words and photo, kept here so the owner can change
// them in one place.

export interface GreetingPhoto {
  /** Image URL, e.g. an import of a file in src/assets. */
  src: string;
  /** What the photo shows, read aloud by VoiceOver. */
  alt: string;
}

export interface GreetingContent {
  heading: string;
  /** One string per paragraph. */
  message: string[];
  /** Optional: the Greeting shows no photo frame without one. */
  photo?: GreetingPhoto;
  button: string;
}

export const GREETING: GreetingContent = {
  heading: 'Happy Birthday!',
  // PLACEHOLDER: the owner's real message goes here.
  message: ['A little game made just for you, with a new Daily Level every day.'],
  // PLACEHOLDER: add the Birthday Greeting photo here, e.g. { src: greetingPhoto, alt: 'Blueberry ...' }.
  photo: undefined,
  button: "Let's play",
};
