import type { TextKey } from './i18n';
import type { GameId } from './stages';

export interface HelpTip {
  /** One thing to say. */
  say: TextKey;
  /** One thing to try away from the screen. */
  try: TextKey;
}

/** For grown-ups: how to help with each level, in order. Talking Board and Free Drawing have no levels. */
export const HELP_TIPS: Partial<Record<GameId, readonly HelpTip[]>> = {
  clock: [
    {
      say: '“Where does the short hand point on this one? And on that one?”',
      try: 'Draw two clocks on paper that look the same, and one that does not. Ask which one is different.',
    },
    {
      say: '“The short hand is the slow one. It tells us the hour.”',
      try: 'Find a clock with hands at home, and point to the short hand together at breakfast and at bedtime.',
    },
    {
      say: '“The long hand is at the top, so it is exactly 7 o’clock.”',
      try: 'Pick one thing that happens on the hour, such as dinner, and look at the clock together when it starts.',
    },
    {
      say: '“The long hand went halfway round, so half the hour is gone.”',
      try: 'Cut a paper circle into four quarters, and lay them on a clock one at a time.',
    },
    {
      say: '“Count by fives with me as I go round the numbers.”',
      try: 'Count by fives on the stairs or while clapping, up to 60. Then do the same round a clock.',
    },
    {
      say: '“Count by fives first. How many small marks are left?”',
      try: 'Guess how long a minute is with eyes closed, then check it on a clock.',
    },
    {
      say: '“How long until the next hour? And how much is left after that?”',
      try: 'Before you go out, ask: if we leave in 25 minutes, what will the clock say?',
    },
  ],
  numbers: [
    {
      say: '“Touch each one as you count. How many is that?”',
      try: 'Count the stairs together, one number for each step.',
    },
    {
      say: '“You counted to the last one. So how many are there altogether?”',
      try: 'Ask for seven spoons for the table, and count them as they go down.',
    },
    {
      say: '“Which has more? How could we check?”',
      try: 'Put two rows of buttons side by side, and see which row sticks out.',
    },
    {
      say: '“We have 6. How many more to make 10?”',
      try: 'Hold up some fingers, and ask how many more make ten.',
    },
    {
      say: '“Can you fill up the ten first? What is left to add?”',
      try: 'Use an egg box with ten spaces. Fill it up, and put the rest beside it.',
    },
    {
      say: '“Both sides have to be the same. What is this side worth?”',
      try: 'Split the same ten raisins in different ways: 6 and 4, 7 and 3.',
    },
    {
      say: '“How many tens do you see? And how many ones?”',
      try: 'Bundle straws into tens with rubber bands, and make the number 34.',
    },
    {
      say: '“Add the tens first. Then the ones.”',
      try: 'Add up two prices from a menu, tens first.',
    },
    {
      say: '“What is the 4 worth in 428? And in 942?”',
      try: 'Look for three-digit numbers on houses, and say which is the biggest.',
    },
    {
      say: '“Is your answer about right? What is 300 and 200?”',
      try: 'Add up the pages of two books. Guess first, and then work it out.',
    },
    {
      say: '“How many rows? How many in each row?”',
      try: 'Look for rows at home: eggs, tiles, muffin tins. Say them as “3 rows of 4”.',
    },
    {
      say: '“How many would each person get if we share fairly?”',
      try: 'Share out grapes between three plates, one at a time.',
    },
    {
      say: '“Into how many equal parts is it cut? How many do we have?”',
      try: 'Cut a sandwich into four equal parts, and eat three quarters of it.',
    },
    {
      say: '“What is the story asking? What do we know already?”',
      try: 'Make up a number story about your day, and let your child solve it. Then swap.',
    },
  ],
  measure: [
    {
      say: '“Which one is longer? How can you tell?”',
      try: 'Line up three spoons with their ends together, from short to long.',
    },
    {
      say: '“How many blocks long is it? Are there any gaps?”',
      try: 'Measure the table in hand spans. Then your child does it with smaller hands.',
    },
    {
      say: '“This one is small, but it is worth more than that one.”',
      try: 'Sort a handful of real coins together, and say the name of each.',
    },
    {
      say: '“Where does it start, and where does it stop?”',
      try: 'Measure pencils with a real ruler. Try one that does not start at 0.',
    },
    {
      say: '“Start with the biggest coin. What do we have so far?”',
      try: 'Empty a coin jar, and count it up, biggest coins first.',
    },
    {
      say: '“How much more until we reach a dollar?”',
      try: 'Play shop at home. Your child is the cashier, and gives you change from a dollar.',
    },
    {
      say: '“How many dollars first? And then how many cents?”',
      try: 'Read price tags out loud: “four dollars and eight cents.”',
    },
    {
      say: '“Let us count up from the price to what we paid.”',
      try: 'Pay with cash once, and check the change together.',
    },
  ],
  shop: [
    {
      say: '“You have 5. Does it cost more than that, or less?”',
      try: 'Give your child a few coins, and let them find something that costs no more.',
    },
    {
      say: '“Could we do without this for a week? And without that?”',
      try: 'In the store, ask for each thing in the cart: do we need it, or want it?',
    },
    {
      say: '“If you pick this one, what is left for the other?”',
      try: 'Give your child a small amount to choose two snacks with.',
    },
    {
      say: '“How much will you have next week? And the week after?”',
      try: 'Draw a row of boxes for something your child saves for, and color one in each week.',
    },
    {
      say: '“What does just one cost in each pack?”',
      try: 'Compare a small and a large pack of the same thing in the store.',
    },
    {
      say: '“What does this money have to do? Give every dollar a job.”',
      try: 'Plan a small treat for the family together, with a fixed amount.',
    },
  ],
  shapes: [
    {
      say: '“What does its edge look like? Is it round or pointed?”',
      try: 'Make shadows on the wall with your hands and a lamp.',
    },
    {
      say: '“Which part of the shape helps you know it?”',
      try: 'Draw around a cup, a key, and a spoon, and match each thing to its outline.',
    },
    {
      say: '“Which ones look alike? What is different about them?”',
      try: 'Put familiar things in a cloth bag, and guess them by touch.',
    },
    {
      say: '“Turn it once more. Does it look like the shadow now?”',
      try: 'Do a jigsaw puzzle, and talk about which way to turn a piece.',
    },
    {
      say: '“Could you turn it to match, or would you have to flip it?”',
      try: 'Lay two gloves side by side. Turn one around: does it ever look like the other?',
    },
  ],
  patterns: [
    {
      say: '“Say it with me: circle, square, circle, square. What is next?”',
      try: 'Clap and stamp in turns, and let your child carry on.',
    },
    {
      say: '“Where does it start again?”',
      try: 'Lay a pattern with three kinds of pasta or blocks, and let your child go on.',
    },
    {
      say: '“Look at both sides of the gap. What would fit?”',
      try: 'Lay a pattern with spoons and forks. Take one away while your child looks away.',
    },
    {
      say: '“How big is the jump each time?”',
      try: 'Count by fives with nickels, or by twos with pairs of socks.',
    },
    {
      say: '“Write the jump between each two numbers. What do you notice?”',
      try: 'Take turns making a number pattern for the other to solve.',
    },
  ],
  letters: [
    {
      say: '“What shape is this letter? Do you see it anywhere else?”',
      try: 'Hunt for the first letter of your child’s name on signs and boxes.',
    },
    {
      say: '“This is the big one. Which small one belongs to it?”',
      try: 'Write big and small letters on paper slips, and match them up.',
    },
    {
      say: '“What is the first sound in ‘moon’? Mmm.”',
      try: 'Play “I spy something that starts with sss.”',
    },
    {
      say: '“Do these two end the same way? Listen: cat, hat.”',
      try: 'Read a rhyming book, and stop before the last word of a line.',
    },
    {
      say: '“Say each sound. Now say them all together.”',
      try: 'Write a three-letter word on a note, and hide it with a treat.',
    },
    {
      say: '“What do you hear first? And what comes after that?”',
      try: 'Let your child write the shopping list, spelled the way it sounds.',
    },
    {
      say: '“Who is it about? And where are they?”',
      try: 'Write a short note each morning, and let your child read it.',
    },
    {
      say: '“Say it in parts. How would you write the first part?”',
      try: 'Pick one tricky word each week, and stick it on the fridge.',
    },
    {
      say: '“What do you think ‘un’ does to this word?”',
      try: 'Collect words with the same beginning: redo, reread, rebuild.',
    },
  ],
  chinese: [
    {
      say: '“How do you say that in Chinese? Say it with me.”',
      try: 'Name three things in Chinese at every meal.',
    },
    {
      say: '“What does this character look like to you?”',
      try: 'Draw the thing and its character side by side on paper.',
    },
    {
      say: '“Which part of the character reminds you of the picture?”',
      try: 'Stick paper notes with characters on the door, the lamp, and the books.',
    },
    {
      say: '“Is the voice going up, down, or staying flat?”',
      try: 'Draw the tone in the air with a finger while you say the word.',
    },
    {
      say: '“What does each character mean on its own?”',
      try: 'Find a word with 火 or 电 in it in a Chinese book or on a sign.',
    },
  ],
  talk: [
    {
      say: '“Can you show me the one that means ‘hungry’?”',
      try: 'Ask your child to point to what they want before you hand it over.',
    },
    {
      say: '“How would you feel? Where do you feel that?”',
      try: 'Say how you feel yourself, once a day, and why.',
    },
    {
      say: '“What could you say to your friend then?”',
      try: 'Act it out with two toys, and let your child speak for one.',
    },
    {
      say: '“Who is it about? What do they want?”',
      try: 'Cut out pictures from a leaflet, and lay a message with them.',
    },
    {
      say: '“‘Who’ asks for a person. Who was it?”',
      try: 'At bedtime, ask one who, one where, and one when about the day.',
    },
  ],
  story: [
    {
      say: '“Look at the face. What happened just before?”',
      try: 'Stop in a picture book, and ask how someone in the picture feels.',
    },
    {
      say: '“What would you say if you were Mia?”',
      try: 'Think back to a quarrel today. What could each one have said?',
    },
    {
      say: '“What do you think will happen now? Why?”',
      try: 'Stop before you turn a page, and guess what comes next.',
    },
    {
      say: '“What came first? And then?”',
      try: 'Tell your morning in four steps: first, next, then, last.',
    },
    {
      say: '“Why did that happen? How do you know?”',
      try: 'When something goes wrong at home, ask what came before it.',
    },
  ],
  draw: [
    {
      say: '“Slowly. Where does the road go now?”',
      try: 'Draw roads on a big sheet of paper, and drive a toy car along them.',
    },
    {
      say: '“Where do you start? And which way do you go?”',
      try: 'Draw shapes with a finger in flour or sand.',
    },
    {
      say: '“What is this going to be? What is still missing?”',
      try: 'Draw half a face, and let your child finish it.',
    },
    {
      say: '“Start at the top. Which line comes next?”',
      try: 'Write a letter on your child’s back with a finger, and let them guess.',
    },
    {
      say: '“Top before bottom, left before right. Which stroke is first?”',
      try: 'Paint characters with water on a dry stone or a paving slab.',
    },
  ],
  sorting: [
    {
      say: '“What is the same about these?”',
      try: 'Let your child sort the laundry: socks, shirts, towels.',
    },
    {
      say: '“Why does that one not fit in?”',
      try: 'Put out four things, one of them odd, and take turns finding it.',
    },
    {
      say: '“What is the same in this row? And in this column?”',
      try: 'Sort buttons by two things at once: size and color.',
    },
    {
      say: '“Which shape does this row still need?”',
      try: 'Make a three by three table with fruit and plates, and leave one place empty.',
    },
    {
      say: '“Which ones can we rule out now?”',
      try: 'Play “guess who” with family photos: not a child, wears glasses.',
    },
    {
      say: '“Who goes before whom? Let us write it down.”',
      try: 'Line up four relatives by age, using only clues.',
    },
  ],
  memory: [
    {
      say: '“What is on this one? Where is it?”',
      try: 'Put three things under cups, and ask where the spoon is.',
    },
    {
      say: '“Say it out loud: the sun is on the left.”',
      try: 'Look at a tray with five things, cover it, and name them.',
    },
    {
      say: '“You saw that one before. Which row was it in?”',
      try: 'Take one thing off a tray in secret. What is gone?',
    },
    {
      say: '“Turn over a new card first. Do you know where the other one is?”',
      try: 'Play with real cards, face down, with six pairs.',
    },
    {
      say: '“How do you remember so many? Do you have a trick?”',
      try: 'Play “I packed my bag”, and add one thing each turn.',
    },
  ],
  echo: [
    {
      say: '“Hum it back to me. Was the second one higher?”',
      try: 'Tap two beats on the table, and let your child tap them back.',
    },
    {
      say: '“Is the tune going up or down?”',
      try: 'Sing a short line of a song, and let your child sing it back.',
    },
    {
      say: '“Listen once with your eyes closed. Then play.”',
      try: 'Fill glasses with different amounts of water, and tap a tune.',
    },
    {
      say: '“Can you split it into two short parts?”',
      try: 'Clap a long rhythm in two halves, and then put them together.',
    },
  ],
};
