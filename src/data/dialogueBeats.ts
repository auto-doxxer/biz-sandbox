import type { DialogueLine, PhoneCheckIn } from '../types/story.ts';

/**
 * Special Time Loop Awakening scenes (Run #2 and Run #3+):
 * Boss jolts awake behind the espresso bar as if snapping out of a vivid two-year dream,
 * and Maya delivers dry, razor-sharp sarcasm before July 1, 2021 resumes.
 */
export function buildTimeLoopAwakeningDialogue(runNumber: number): DialogueLine[] {
  if (runNumber === 2) {
    return [
      {
        speaker: 'boss',
        stageDirection: 'gasping, gripping both edges of the espresso counter',
        text: 'Wait—JULY FIRST, 2021?! The Brazil frost—the 8% interest rates—the bank run—was all of that a dream?!',
      },
      {
        speaker: 'maya',
        stageDirection: 'staring completely deadpan while polishing a ceramic mug',
        text: 'Whoa. Easy there, boss. You just stared blankly into the milk pitcher for forty seconds muttering about “variable interest rates.” You okay, or did you triple-shot the dark roast again?',
        replies: [
          {
            id: 'loop2-r1',
            label: '“I literally just lived through the next two years, Maya!”',
            description: 'Try explaining the time loop (good luck)',
            action: 'free',
            followUp: [
              {
                speaker: 'maya',
                stageDirection: 'raising one slow, unimpressed eyebrow',
                text: 'Uh-huh. Sure you did, Nostradamus. Well, if you’re a time traveler now, maybe use your psychic powers to keep us from going broke before Friday. Speaking of which—Hale just walked in.',
              },
            ],
          },
          {
            id: 'loop2-r2',
            label: '“Never mind... just the most stressful nightmare of my life.”',
            description: 'Play it cool and keep your memories in your pocket',
            action: 'free',
            followUp: [
              {
                speaker: 'maya',
                stageDirection: 'smirking dryly',
                text: 'Must’ve been brutal—you looked like you’d seen a ghost. Anyway, try not to zone out—Hale just walked through the door.',
              },
            ],
          },
        ],
      },
      {
        speaker: 'hale',
        stageDirection: 'sliding onto his counter stool and squinting at you',
        text: 'You again. Learned anything this time? Double espresso—and turn up the TV.',
        triggerTvOverlay: true,
      },
    ];
  }

  return [
    {
      speaker: 'boss',
      stageDirection: 'blinking hard as the 6:45 AM sunlight hits the counter again',
      text: `July 1st... again. Same sunbeam. Same lukewarm espresso bar. Round ${runNumber}—this time I’m not missing a single trap.`,
    },
    {
      speaker: 'maya',
      stageDirection: 'leaning on her elbow with a knowing smirk',
      text: 'Let me guess—another “prophetic vision” about coffee beans and Federal Reserve press conferences? Honestly, boss, if you keep zoning out like that I’m charging you a consultation fee too.',
      replies: [
        {
          id: 'loop3-r1',
          label: '“Laugh all you want, Maya—this run is going to be Rank S.”',
          description: 'Own the déjà vu with full confidence',
          action: 'free',
          followUp: [
            {
              speaker: 'maya',
              stageDirection: 'chuckling softly',
              text: 'Big talk for 6:45 in the morning. Prove it, boss—oh, here comes Hale right on schedule.',
            },
          ],
        },
        {
          id: 'loop3-r2',
          label: '“Just tell me you’re ready for the morning rush.”',
          description: 'Stay focused and sharp',
          action: 'free',
          followUp: [
            {
              speaker: 'maya',
              stageDirection: 'tying her green apron tight',
              text: 'Born ready. And right on cue—here comes Hale.',
            },
          ],
        },
      ],
    },
    {
      speaker: 'hale',
      stageDirection: 'taking his usual stool with a dry look',
      text: 'Don’t look at me like that, kid. I only remember the coffee. Double espresso—and turn up the TV.',
      triggerTvOverlay: true,
    },
  ];
}

/**
 * Full 24-month interactive Visual Novel dialogue scripts faithfully adapted from
 * Kendrick's 26-page Word script:
 * - Equalizes Maya, Jake, and Hale across all 24 months
 * - Includes Month 1's natural, relaxed TV + Hale tutorial (never robotic)
 * - Gives the player meaningful inline replies whenever characters speak to them
 */
export const ENHANCED_MONTH_DIALOGUES: Record<number, DialogueLine[]> = {
  1: [
    {
      speaker: 'maya',
      stageDirection: 'tying her green barista apron',
      text: 'Morning, boss. Must be nice. I pull two hundred shots a day, and you just... decide things.',
      replies: [
        {
          id: 'm1-r1-a',
          label: '“Deciding is harder than it looks, Maya.”',
          description: 'Play along with Maya’s morning sarcasm',
          action: 'free',
          followUp: [
            {
              speaker: 'maya',
              stageDirection: 'smirking over the espresso machine',
              text: 'Sure it is. Look, I keep the espresso flowing; you handle the beans, prices, and big calls. Try not to bankrupt us before my shift ends.',
            },
          ],
        },
        {
          id: 'm1-r1-b',
          label: '“Want to trade jobs for a day?”',
          description: 'Tease Maya back',
          action: 'free',
          followUp: [
            {
              speaker: 'maya',
              stageDirection: 'laughing softly',
              text: 'Ha. Pass. I’ll stick to oat milk art—you handle the money and the big calls. Just keep the lights on, boss.',
            },
          ],
        },
      ],
    },
    {
      speaker: 'hale',
      stageDirection: 'sliding onto his usual counter stool',
      text: 'Double espresso. And turn up the TV.',
      triggerTvOverlay: true,
    },
    {
      speaker: 'maya',
      stageDirection: 'gesturing casually toward the Wall TV in the corner',
      text: 'Fair warning, boss: that’s Hale. Retired econ professor. If that Wall TV up in the corner ever throws out a finance word you don’t get, click the TV and tap the word—he’ll explain it right here.',
    },
    {
      speaker: 'hale',
      stageDirection: 'adjusting his round glasses',
      text: 'The basics on the TV are always free. Anything deeper costs extra.',
      replies: [
        {
          id: 'm1-tut-ask',
          label: '“Wait—what’s ‘Arabica’ on the TV right now?”',
          description: 'Free · Try asking Hale a quick basic definition',
          action: 'free',
          followUp: [
            {
              speaker: 'hale',
              stageDirection: 'nodding once',
              text: 'The bean most specialty cafés brew. Its world price is set on the commodity market—and you pay it whether you like it or not.',
            },
            {
              speaker: 'maya',
              stageDirection: 'winking casually',
              text: 'See? Click that Wall TV anytime if you want to re-check the news or tap any underlined term. Always free.',
            },
          ],
        },
        {
          id: 'm1-tut-skip',
          label: '“Good to know—I’ll click the TV whenever I need a refresher.”',
          description: 'Free · Keep the morning moving',
          action: 'free',
          followUp: [
            {
              speaker: 'maya',
              stageDirection: 'checking her phone',
              text: 'Cool. Speaking of beans—the supplier just texted me.',
            },
          ],
        },
      ],
    },
    {
      speaker: 'maya',
      stageDirection: 'reading her phone screen',
      text: 'Because of that Brazil frost on the news, wholesale bean prices are jumping next month. Shocking, I know.',
    },
    {
      speaker: 'jake',
      stageDirection: 'bursting through the door, waving his phone',
      text: 'Bro! Did you see the frost headline?! Raise the latte price fifty cents TODAY. Coffee’s trending everywhere—nobody will even blink!',
    },
    {
      speaker: 'maya',
      stageDirection: 'deadpan',
      text: 'Easy for you to say, Jake. You’re not the one facing Rosa when a latte jumps to $5.50 before any other café moves.',
    },
    {
      speaker: 'hale',
      stageDirection: 'calmly sipping his double espresso',
      text: 'Frost kills trees, kid. Trees take years to grow back. Want my full breakdown? No such thing as a free lunch.',
    },
  ],

  2: [
    {
      speaker: 'maya',
      stageDirection: 'wiping down the steam wand',
      text: 'Slower morning with all the Delta news on TV, boss. Still—our regulars look like they need caffeine more than ever.',
    },
    {
      speaker: 'jake',
      stageDirection: 'tapping his iced cold brew',
      text: 'Bro, people are staying local! They’re gonna treat themselves even MORE. Watch sales explode!',
    },
    {
      speaker: 'hale',
      stageDirection: 'tapping the newspaper beside his cup',
      text: 'Consumer sentiment just plunged from 81.2 to 70.3. Care to guess what really happens to a $5 coffee shop, kid? Answer right and I’ll knock $50 off my advice fee.',
      replies: [
        {
          id: 'm2-r1',
          label: '“Alright Hale, hit me with the quiz.”',
          description: 'Free · Answer Hale’s Pop Quiz to earn a permanent $50 fee discount',
          action: 'free',
        },
        {
          id: 'm2-r2',
          label: '“Wait—$50 off your advice permanently? Let’s do it.”',
          description: 'Free · Earn Hale’s respect and discount',
          action: 'free',
        },
      ],
    },
  ],

  3: [
    {
      speaker: 'maya',
      stageDirection: 'leaning across the counter, unusually serious',
      text: 'Boss, can we talk? The burger place down the street pays two bucks more an hour. Two of us are thinking about leaving.',
      replies: [
        {
          id: 'm3-r1',
          label: '“Two bucks? Come on, Maya—if someone leaves, I’ll just hire someone new.”',
          description: 'Push back on the wage request',
          action: 'free',
          followUp: [
            {
              speaker: 'maya',
              stageDirection: 'raising an eyebrow',
              text: 'Good luck with that. That burger place has had a “Now Hiring” sign in the window since June.',
            },
          ],
        },
        {
          id: 'm3-r2',
          label: '“Wait—is it really that hard to hire right now?”',
          description: 'Ask Maya what she’s seeing on the street',
          action: 'free',
          followUp: [
            {
              speaker: 'maya',
              stageDirection: 'pointing out the front window',
              text: 'Every shop on this block has a “Now Hiring” sign. Good baristas don’t grow on trees, boss.',
            },
          ],
        },
      ],
    },
    {
      speaker: 'hale',
      stageDirection: 'not looking up from his paper',
      text: 'She’s right, kid. Workers are scarce. Scarce things get expensive.',
    },
    {
      speaker: 'jake',
      stageDirection: 'jumping in from the corner table',
      text: 'Scarcity? Bro, unemployment is still over FIVE percent! Tons of people want jobs. Don’t let them hold you hostage!',
    },
    {
      speaker: 'hale',
      stageDirection: 'setting his paper down',
      text: 'Like I said, kid. No free lunch. You want the real answer on that unemployment number, it’s a month of espressos.',
    },
  ],

  4: [
    {
      speaker: 'maya',
      stageDirection: 'staring at an almost empty storage shelf',
      text: 'Boss, we’re down to one box of lids. Delivery never came—supplier says their ships are stuck off California. They’ll sell us three months of cups now, for 30% extra.',
      replies: [
        {
          id: 'm4-r1',
          label: '“Thirty percent extra?! That’s highway robbery.”',
          description: 'React to the sudden supplier markup',
          action: 'free',
        },
        {
          id: 'm4-r2',
          label: '“What happens if we actually run out of cups?”',
          description: 'Ask about the stockout risk',
          action: 'free',
          followUp: [
            {
              speaker: 'maya',
              stageDirection: 'shrugging deadpan',
              text: 'Unless customers want hot espresso poured straight into their hands, we’d lose a whole week of sales.',
            },
          ],
        },
      ],
    },
    {
      speaker: 'jake',
      stageDirection: 'grinning confidently',
      text: 'Classic panic pricing, bro! Wait two weeks and they’ll be begging you to buy those cups at normal price.',
    },
    {
      speaker: 'hale',
      stageDirection: 'staring at the Wall TV with a strange flicker of déjà vu',
      text: 'Funny. Feels like we’ve had this exact conversation before... Nobody knows how long those ships wait, kid. So don’t guess. Do the napkin math. This one’s free.',
    },
  ],

  5: [
    {
      speaker: 'jake',
      stageDirection: 'waving his phone excitedly',
      text: 'Thirty-year high on inflation, baby! Raise the drinks. Nobody skips their morning latte over thirty cents!',
    },
    {
      speaker: 'maya',
      stageDirection: 'arranging the pastry display',
      text: 'And the muffins? People already side-eye the $4 muffin tag. I see the hesitation every single morning.',
      replies: [
        {
          id: 'm5-r1',
          label: '“So customers react differently to coffee vs. pastries?”',
          description: 'Follow up on Maya’s floor observation',
          action: 'free',
          followUp: [
            {
              speaker: 'maya',
              stageDirection: 'nodding',
              text: 'People NEED their coffee to survive Tuesday. Nobody needs a four-dollar blueberry muffin.',
            },
          ],
        },
        {
          id: 'm5-r2',
          label: '“What if we keep ALL prices frozen to build loyalty?”',
          description: 'Test the loyal-pricing angle',
          action: 'free',
          followUp: [
            {
              speaker: 'jake',
              stageDirection: 'laughing',
              text: 'Bro, loyalty doesn’t pay your milk invoice when inflation is 6.2%!',
            },
          ],
        },
      ],
    },
    {
      speaker: 'hale',
      stageDirection: 'adjusting his cuffs',
      text: 'Every café in town is raising prices now. Question is, what do your customers actually care about?',
    },
    {
      speaker: 'jake',
      stageDirection: 'leaning in with a grin',
      text: 'I can break it all down for you, bro—fifty bucks. Way cheaper than the old man.',
    },
  ],

  6: [
    {
      speaker: 'maya',
      stageDirection: 'calling in early morning, coughing softly',
      text: 'Boss... Tom and I both tested positive for Omicron. We’re out for two weeks. I’m really sorry.',
      replies: [
        {
          id: 'm6-r1',
          label: '“Don’t apologize, Maya—just get rest. We’ll figure it out.”',
          description: 'Reassure Maya and keep morale strong',
          action: 'free',
        },
        {
          id: 'm6-r2',
          label: '“Rough timing, but health comes first. Drink tea and rest.”',
          description: 'Stay calm and supportive',
          action: 'free',
        },
      ],
    },
    {
      speaker: 'sam',
      stageDirection: 'glancing up from the espresso bar',
      text: 'Only two of us on shift, boss. I can pull overtime—time-and-a-half—if you want to stay open all day. Or we close afternoons.',
    },
    {
      speaker: 'hale',
      stageDirection: 'without looking up from his crossword',
      text: 'Close the afternoons. Never pay overtime for an empty room, kid.',
    },
    {
      speaker: 'jake',
      stageDirection: 'walking in with his laptop under his arm',
      text: 'Empty?! Hale, look around! Everyone’s stuck working from home and dying for an excuse to get out in the afternoon. I’m here every day at 2 PM. Keep the doors open!',
    },
  ],

  7: [
    {
      speaker: 'maya',
      stageDirection: 'exhausted, watching the morning line stretch to the door',
      text: 'Ten? Twelve walkouts this morning, boss. I stopped counting. One espresso machine can’t keep up. Also, the bank emailed you a $20,000 loan offer.',
      replies: [
        {
          id: 'm7-r1',
          label: '“A second machine could save those ten customers a day...”',
          description: 'Consider expanding capacity',
          action: 'free',
        },
        {
          id: 'm7-r2',
          label: '“Wait—should we finance it or just pay cash?”',
          description: 'Weigh debt vs. cash cushion',
          action: 'free',
        },
      ],
    },
    {
      speaker: 'jake',
      stageDirection: 'snapping his fingers',
      text: 'Take the variable-rate loan, obviously! Rates have been near zero for two years—they’re not going anywhere, bro!',
    },
    {
      speaker: 'hale',
      stageDirection: 'sliding a clean kraft napkin across the counter',
      text: 'Money’s cheap today, kid. Today. Before you borrow a dime, let’s check if the machine even pays for itself on a napkin.',
    },
  ],

  8: [
    {
      speaker: 'maya',
      stageDirection: 'hanging up the shop phone',
      text: 'Supplier called again. Beans are at a ten-year high, and they’re offering a 12-month price lock—3% off if we sign this week.',
    },
    {
      speaker: 'jake',
      stageDirection: 'pointing dramatically at the TV',
      text: 'War, inflation, frost—prices ONLY go one way, bro! Lock beans for a full year before it hits $3 a pound!',
      replies: [
        {
          id: 'm8-r1',
          label: '“Locking beans in July worked great—isn’t this the same thing?”',
          description: 'Compare February 2022 to July 2021',
          action: 'free',
          followUp: [
            {
              speaker: 'hale',
              stageDirection: 'leaning forward sharply',
              text: 'Same action. Totally different price. Beans are already up nearly 50% since last summer—prices this far above normal rarely stay there forever.',
            },
          ],
        },
        {
          id: 'm8-r2',
          label: '“Wait—why is the supplier suddenly offering a discount to lock in?”',
          description: 'Question the supplier’s timing',
          action: 'free',
          followUp: [
            {
              speaker: 'maya',
              stageDirection: 'raising an eyebrow',
              text: 'Now THAT’S a boss question. When a supplier begs you to lock at a 10-year high, maybe they think prices are peaking.',
            },
            {
              speaker: 'hale',
              stageDirection: 'nodding approvingly',
              text: 'Listen to Maya, kid. Prices this far above normal rarely stay there forever.',
            },
          ],
        },
      ],
    },
  ],

  9: [
    {
      speaker: 'jake',
      stageDirection: 'slapping a glossy startup business card onto the counter',
      text: 'HUGE news, bro! The tech startup across the street wants daily coffee for all 80 employees! We just hire one barista and take an $8,000 grinder loan. Rates rising means the economy’s booming!',
    },
    {
      speaker: 'maya',
      stageDirection: 'deadpan, wiping a mug',
      text: 'Booming. Sure. We can barely staff the morning rush, so yeah, let’s drop eighty tech bros on the counter at 8:30 AM.',
      replies: [
        {
          id: 'm9-r1',
          label: '“Eighty guaranteed cups a day is huge money though, Maya.”',
          description: 'Weigh the upside of a big client',
          action: 'free',
        },
        {
          id: 'm9-r2',
          label: '“Hold on—what does a Fed rate hike do to a startup?”',
          description: 'Connect the TV macro news to the startup client',
          action: 'free',
        },
      ],
    },
    {
      speaker: 'hale',
      stageDirection: 'tapping the Fed headline on the table',
      text: 'Rates just went up for the first time since 2018, kid. Ask yourself what happens to a company that runs on borrowed money.',
    },
    {
      speaker: 'jake',
      stageDirection: 'grinning wide',
      text: 'Relax, old man! They just raised a funding round! I’ll walk you through the numbers for fifty bucks.',
    },
  ],

  10: [
    {
      speaker: 'jake',
      stageDirection: 'scrolling financial Twitter nervously',
      text: 'Whoa—GDP just went negative! -1.4%! Every podcast is screaming RECESSION, bro!',
    },
    {
      speaker: 'maya',
      stageDirection: 'glancing out at the full café tables',
      text: 'Weirdest recession I’ve ever seen. Everybody out there still has a job and a $5 latte.',
    },
    {
      speaker: 'hale',
      stageDirection: 'folding his newspaper with a sly look',
      text: 'GDP went negative. Everyone’s yelling “recession.” What do YOU think, kid? Get it right and my advice gets $50 cheaper.',
      replies: [
        {
          id: 'm10-r1',
          label: '“Let’s hear the question, Hale.”',
          description: 'Free · Take Hale’s Quiz for another -$50 fee discount',
          action: 'free',
        },
      ],
    },
  ],

  11: [
    {
      speaker: 'maya',
      stageDirection: 'slapping a damp dairy invoice onto the bar',
      text: 'Milk went up. Again. Third time this year, in case anyone’s counting. Which I am. Dairy guy says it’s feed and diesel.',
    },
    {
      speaker: 'hale',
      stageDirection: 'waving a dismissive hand',
      text: 'Milk prices have barely moved in a decade. It’ll settle down on its own, kid.',
      replies: [
        {
          id: 'm11-r1',
          label: '“So we just... wait and absorb the milk hike?”',
          description: 'Question Hale’s relaxed view',
          action: 'free',
        },
        {
          id: 'm11-r2',
          label: '“Wait—check the TV: dairy jumped +2.4% in ONE month!”',
          description: 'Point out the fresh FRED dairy data',
          action: 'free',
        },
      ],
    },
    {
      speaker: 'jake',
      stageDirection: 'pointing straight at the espresso menu',
      text: 'No way! Don’t eat the cost—charge extra for oat milk and large sizes! Every chain does it, and nobody ordering an oat latte is counting cents!',
    },
    {
      speaker: 'hale',
      stageDirection: 'frowning slightly',
      text: 'Like I said, kid. No free lunch. Want my full reasoning—or Jake’s fifty-dollar take—it’s your call.',
    },
  ],

  12: [
    {
      speaker: 'rosa',
      stageDirection: 'in teal hospital scrubs, looking tired at the register',
      text: 'Just a small drip today, please. Lattes are a weekend thing now.',
      replies: [
        {
          id: 'm12-r1',
          label: '“Rough shift, Rosa? Hot drip coming right up.”',
          description: 'Keep the warm neighborhood vibe',
          action: 'free',
        },
        {
          id: 'm12-r2',
          label: '“Everything okay? Groceries and gas really biting lately?”',
          description: 'Check in with a loyal regular',
          action: 'free',
          followUp: [
            {
              speaker: 'rosa',
              stageDirection: 'giving a tired smile',
              text: 'Yeah... gas, rent, groceries—all at once. Still love this place, just watching every dollar.',
            },
          ],
        },
      ],
    },
    {
      speaker: 'maya',
      stageDirection: 'after Rosa walks out',
      text: 'That’s the fourth regular this week who switched from lattes to small drip, boss. Sentiment’s at 50.0—lowest on record.',
    },
    {
      speaker: 'jake',
      stageDirection: 'pumping his fist',
      text: 'Discount, bro! Twenty percent off weekday mornings! Volume is king!',
    },
    {
      speaker: 'hale',
      stageDirection: 'quietly setting his cup down',
      text: 'When people tighten their belts, give them a cheaper way in. Not a cheaper everything.',
    },
  ],

  13: [
    {
      speaker: 'hale',
      stageDirection: 'tapping the TV headline solemnly',
      text: 'Two negative quarters of GDP. In my day that meant layoffs were coming. Trim the staff before it hits you, kid.',
    },
    {
      speaker: 'maya',
      stageDirection: 'freezing mid-pour, glaring straight at you',
      text: 'Wait. Are you firing someone? Because I have VERY strong opinions about this.',
      replies: [
        {
          id: 'm13-r1',
          label: '“Whoa—nobody’s getting fired yet, Maya. Let’s look at the numbers.”',
          description: 'Calm Maya down and check all the FRED data',
          action: 'free',
        },
        {
          id: 'm13-r2',
          label: '“Wait—unemployment is 3.6%. Is that really a recession?”',
          description: 'Spot the quiet FRED labor indicator behind the loud GDP headline',
          action: 'free',
        },
      ],
    },
    {
      speaker: 'jake',
      stageDirection: 'laughing out loud',
      text: 'Recession?! Hale, half my friends just switched jobs for a RAISE! Nobody’s getting laid off—they’re getting poached! When people have jobs, they buy coffee!',
    },
  ],

  14: [
    {
      speaker: 'jake',
      stageDirection: 'doing a little victory dance',
      text: 'ZERO PERCENT INFLATION!! Prices stopped rising! We beat inflation, bro!',
    },
    {
      speaker: 'maya',
      stageDirection: 'staring flatly at Jake',
      text: 'Funny. My grocery receipt yesterday definitely didn’t get that memo.',
    },
    {
      speaker: 'hale',
      stageDirection: 'grinning for once',
      text: 'Zero percent this month, kid. So prices stopped rising—right? Answer carefully.',
      replies: [
        {
          id: 'm14-r1',
          label: '“Hold on—I know this trick. Let’s see the quiz!”',
          description: 'Free · Answer Hale’s Quiz on monthly vs. yearly inflation',
          action: 'free',
        },
      ],
    },
  ],

  15: [
    {
      speaker: 'maya',
      stageDirection: 'handing you a supplier letter',
      text: 'Supplier says we can pay invoices in 60 days instead of 30—for a “small” 2% fee. Thoughts?',
    },
    {
      speaker: 'jake',
      stageDirection: 'smiling effortlessly',
      text: 'Two percent for two extra months of cash? Bro, that’s practically free money!',
      replies: [
        {
          id: 'm15-r1',
          label: '“Wait—2% every 60 days... what is that per YEAR?”',
          description: 'Annualize the hidden financing cost',
          action: 'free',
          followUp: [
            {
              speaker: 'hale',
              stageDirection: 'nodding slowly',
              text: 'Do 2% six times a year and you’re paying ~12% APR—more expensive than a bank loan. Never trust a “small” fee without annualizing it.',
            },
          ],
        },
        {
          id: 'm15-r2',
          label: '“Keeping cash longer sounds tempting with rates climbing...”',
          description: 'Weigh liquidity vs. cost',
          action: 'free',
          followUp: [
            {
              speaker: 'hale',
              stageDirection: 'tapping the counter',
              text: 'Two percent for two months. Do that six times a year and tell me it’s free, kid.',
            },
          ],
        },
      ],
    },
  ],

  16: [
    {
      speaker: 'maya',
      stageDirection: 'smiling over the morning delivery',
      text: 'Good surprise for once: wholesale beans dropped 10% this month as Brazil’s harvest recovered.',
    },
    {
      speaker: 'jake',
      stageDirection: 'leaning across the counter',
      text: 'Pass it straight to customers! Cut lattes by a quarter—you’ll be a neighborhood legend, bro!',
      replies: [
        {
          id: 'm16-r1',
          label: '“How much of a $5 latte is actually the coffee beans?”',
          description: 'Check unit economics before cutting prices',
          action: 'free',
          followUp: [
            {
              speaker: 'hale',
              stageDirection: 'holding up a dime',
              text: 'Beans are about a dime of a five-dollar latte, kid. Your rent, milk, and wages are still climbing.',
            },
          ],
        },
        {
          id: 'm16-r2',
          label: '“Wouldn’t customers really appreciate a 25¢ break?”',
          description: 'Consider customer goodwill',
          action: 'free',
          followUp: [
            {
              speaker: 'maya',
              stageDirection: 'sighing gently',
              text: 'They’d smile for a day, boss—while our rent and payroll still eat us alive.',
            },
          ],
        },
      ],
    },
  ],

  17: [
    {
      speaker: 'dev',
      stageDirection: 'carrying a cardboard box of desk supplies',
      text: 'Last coffee for a while, folks. They laid off half the startup this morning.',
      replies: [
        {
          id: 'm17-r1',
          label: '“I’m so sorry, Dev. Today’s cup is on the house.”',
          description: 'Show kindness to a longtime regular',
          action: 'free',
          followUp: [
            {
              speaker: 'dev',
              stageDirection: 'offering a quiet grateful smile',
              text: 'Thanks, boss. Really appreciate this place. See you when I land the next gig.',
            },
          ],
        },
        {
          id: 'm17-r2',
          label: '“Hang in there, Dev—our couches are always open for job hunting.”',
          description: 'Support your community',
          action: 'free',
          followUp: [
            {
              speaker: 'dev',
              stageDirection: 'nodding warmly',
              text: 'Means a lot. Best Wi-Fi and best coffee on the block.',
            },
          ],
        },
      ],
    },
    {
      speaker: 'maya',
      stageDirection: 'quiet after Dev leaves, holding the sales clipboard',
      text: 'Third tech regular this week. Oh—and your seasonal pumpkin menu? Eleven sold yesterday. Eleven.',
    },
    {
      speaker: 'hale',
      stageDirection: 'frowning stubbornly',
      text: 'You already sunk $3,000 into that pumpkin menu, kid. Give it the whole season before you quit on it.',
    },
    {
      speaker: 'jake',
      stageDirection: 'shaking his head sharply',
      text: 'Nah, Hale’s wrong on this one! Kill it now! Nobody’s buying pumpkin—move those ingredients into drinks that actually sell!',
    },
  ],

  18: [
    {
      speaker: 'maya',
      stageDirection: 'peeking at the monthly register summary',
      text: 'We’ve got about $10,000 sitting idle in the checking account, boss. What’s the plan?',
    },
    {
      speaker: 'jake',
      stageDirection: 'pointing at the bank ad on TV',
      text: 'CD rates finally jumped to 1.07%! Lock that ten grand in a 12-month CD, bro—free money while you sleep!',
      replies: [
        {
          id: 'm18-r1',
          label: '“Wait—1.07% interest when inflation is still 7.1%?”',
          description: 'Compare nominal yield to inflation',
          action: 'free',
        },
        {
          id: 'm18-r2',
          label: '“Safe bank interest sounds nice... or is there a catch?”',
          description: 'Ask Hale to run the numbers',
          action: 'free',
        },
      ],
    },
    {
      speaker: 'hale',
      stageDirection: 'grabbing a napkin and a pen',
      text: '“Up” compared to what, kid? Let’s check what your savings REALLY earn on a napkin.',
    },
  ],

  19: [
    {
      speaker: 'maya',
      stageDirection: 'reading a printed email from the landlord',
      text: 'Lease renewal time. Landlord offers two deals: Fixed +8% a year for three years (with 3 cheap teaser months), OR rent that adjusts once a year with CPI inflation.',
    },
    {
      speaker: 'hale',
      stageDirection: 'speaking with total confidence',
      text: 'Take the fixed one, kid. You learned it yourself last year: certainty is worth paying for.',
    },
    {
      speaker: 'jake',
      stageDirection: 'cutting in sharply—for once sounding totally sharp',
      text: 'Whoa, hold up! Inflation has fallen SIX months in a row! Why on earth would you lock in 8% raises for three years while inflation is cooling?!',
      replies: [
        {
          id: 'm19-r1',
          label: '“Wait—last year Hale said lock fixed, and now Jake’s arguing the opposite...”',
          description: 'Weigh where inflation is HEADING vs. where it WAS',
          action: 'free',
        },
        {
          id: 'm19-r2',
          label: '“What about moving two blocks away for 20% cheaper rent?”',
          description: 'Ask Maya about moving locations',
          action: 'free',
          followUp: [
            {
              speaker: 'maya',
              stageDirection: 'rolling her eyes',
              text: 'Move off our corner? We’d pay $5k to move and lose a quarter of our foot traffic overnight.',
            },
          ],
        },
      ],
    },
  ],

  20: [
    {
      speaker: 'jake',
      stageDirection: 'groaning at the Wall TV',
      text: 'Are you kidding me?! Inflation fell SEVEN months straight and the Fed STILL hiked rates again?!',
    },
    {
      speaker: 'maya',
      stageDirection: 'pouring a cortado',
      text: 'Honestly, even I’m confused on that one. Why won’t they stop hiking?',
    },
    {
      speaker: 'hale',
      stageDirection: 'looking right at you over his glasses',
      text: 'Final Pop Quiz, kid. Inflation’s been falling for seven months and the Fed hiked anyway. Why?',
      replies: [
        {
          id: 'm20-r1',
          label: '“I’ve got this—bring on the quiz, Hale.”',
          description: 'Free · Answer Hale’s final quiz',
          action: 'free',
        },
      ],
    },
  ],

  21: [
    {
      speaker: 'maya',
      stageDirection: 'watching you hang up the phone with the bank',
      text: 'You look pale, boss. Don’t tell me—the bank cut our credit line after Silicon Valley Bank collapsed?',
    },
    {
      speaker: 'jake',
      stageDirection: 'genuinely panicked',
      text: 'Pull ALL our cash out TODAY, bro! If SVB can go under, any bank can! My buddy lost everything in crypto last year!',
    },
    {
      speaker: 'hale',
      stageDirection: 'deadpan',
      text: 'Your buddy’s crypto wasn’t in an FDIC-insured bank, son.',
    },
    {
      speaker: 'maya',
      stageDirection: 'lowering her voice nervously',
      text: 'Real talk, boss... should I be worried about my paycheck clearing this month?',
      replies: [
        {
          id: 'm21-r1',
          label: '“You’re completely safe, Maya. Bank deposits are FDIC-insured up to $250,000.”',
          description: 'Reassure Maya with real banking facts',
          action: 'free',
          followUp: [
            {
              speaker: 'maya',
              stageDirection: 'exhaling in relief',
              text: 'Thank goodness. Okay—back to pulling shots.',
            },
          ],
        },
        {
          id: 'm21-r2',
          label: '“Don’t panic—let’s stay calm and protect our cash reserve.”',
          description: 'Keep the team steady during the bank-run headlines',
          action: 'free',
          followUp: [
            {
              speaker: 'maya',
              stageDirection: 'nodding steadily',
              text: 'Got it, boss. Calm heads win.',
            },
          ],
        },
      ],
    },
  ],

  22: [
    {
      speaker: 'maya',
      stageDirection: 'staring worriedly out the front window',
      text: 'Big corporate chain just opened right across the street. TWO-DOLLAR lattes all month. Our morning line is half what it was yesterday! We HAVE to match their price before we lose everyone!',
    },
    {
      speaker: 'jake',
      stageDirection: 'surprisingly calm, sipping his drip coffee',
      text: 'Chill, Maya. Seriously. Chain coffee is for commuters in a rush. Our people come here for YOU, the playlist, and the couches. Don’t fight a price war with a billion-dollar chain.',
      replies: [
        {
          id: 'm22-r1',
          label: '“Wait—Jake is being the voice of reason right now?!”',
          description: 'Notice the surprising role reversal',
          action: 'free',
          followUp: [
            {
              speaker: 'jake',
              stageDirection: 'beaming proudly',
              text: 'Growth arc, bro! You can’t out-discount a mega-chain—you out-love them!',
            },
          ],
        },
        {
          id: 'm22-r2',
          label: '“Hale, you’re unusually quiet—what do you think?”',
          description: 'Check in with Hale',
          action: 'free',
          followUp: [
            {
              speaker: 'hale',
              stageDirection: 'silently sipping his espresso with a faint nod',
              text: 'You’ve run this shop for twenty-two months, kid. You don’t need me for this one.',
            },
          ],
        },
      ],
    },
  ],

  23: [
    {
      speaker: 'maya',
      stageDirection: 'checking off morning deliveries',
      text: 'Good news for once—don’t get used to it. Milk’s down again, and wholesale beans are cheaper than last year.',
    },
    {
      speaker: 'jake',
      stageDirection: 'slapping the counter excitedly',
      text: 'Then CUT prices 5%! Win back everyone we lost in 2022! Be the neighborhood hero, bro!',
      replies: [
        {
          id: 'm23-r1',
          label: '“Wait—are other restaurants and cafés cutting prices right now?”',
          description: 'Check Food Away From Home CPI (+0.5% this month!)',
          action: 'free',
        },
        {
          id: 'm23-r2',
          label: '“Wouldn’t cutting prices bring back lost traffic?”',
          description: 'Test Jake’s intuition',
          action: 'free',
        },
      ],
    },
    {
      speaker: 'hale',
      stageDirection: 'pointing out the sunlit window',
      text: 'Before you touch that chalkboard, look at what everyone else on this street is charging.',
    },
  ],

  24: [
    {
      speaker: 'jake',
      stageDirection: 'bursting in waving a shiny renovation brochure',
      text: 'IT’S OVER! The Fed paused! Rates will be falling by Christmas! This company will do a full shop renovation on a lease—with ZERO payments until next year!',
    },
    {
      speaker: 'maya',
      stageDirection: 'eyeballing the worn-out sofa',
      text: 'Final month of our two-year run, boss. A renovation would be nice—the couches are held together by pure spite at this point.',
      replies: [
        {
          id: 'm24-r1',
          label: '“‘No payments until next year’ sounds a little too good to be true...”',
          description: 'Question deferred liabilities before final valuation',
          action: 'free',
        },
        {
          id: 'm24-r2',
          label: '“We made it to Month 24! Let’s make sure we finish strong.”',
          description: 'Focus on the final balance sheet',
          action: 'free',
        },
      ],
    },
    {
      speaker: 'hale',
      stageDirection: 'raising his espresso cup in a rare subtle salute',
      text: '“No payments until next year” isn’t the same as “no payments,” kid. One last call.',
    },
  ],
};

export const ENHANCED_VARIANT_DIALOGUES: Record<number, { flag: string; lines: DialogueLine[] }> = {
  15: {
    flag: 'variableLoan',
    lines: [
      {
        speaker: 'maya',
        stageDirection: 'handing you an envelope stamped URGENT from the bank',
        text: 'Bad news, boss. Our variable-rate loan payment just jumped AGAIN after the Fed’s third 0.75% hike.',
      },
      {
        speaker: 'jake',
        stageDirection: 'trying to stay upbeat',
        text: 'Hang in there, bro! Wall Street thinks the Fed cuts rates next year. Don’t lock in an 8.5% fixed rate at the peak!',
        replies: [
          {
            id: 'm15-v-r1',
            label: '“Didn’t the market swear rates would stay near zero last year too?”',
            description: 'Remember how wrong rate forecasts can be',
            action: 'free',
          },
          {
            id: 'm15-v-r2',
            label: '“Should we switch to fixed or pay down principal with cash?”',
            description: 'Compare refinancing vs. draining liquidity',
            action: 'free',
          },
        ],
      },
      {
        speaker: 'hale',
        stageDirection: 'looking dryly over his newspaper',
        text: 'The market thought rates would stay at zero last year, too.',
      },
    ],
  },
  16: {
    flag: 'lockedBeans12',
    lines: [
      {
        speaker: 'maya',
        stageDirection: 'sighing over the wholesale market sheet',
        text: 'Beans just tumbled 10%, boss. Which means our 12-month lock from February has us overpaying for five more months.',
      },
      {
        speaker: 'jake',
        stageDirection: 'cringing slightly',
        text: 'Break the contract! Pay the 10% penalty and stop the bleeding, bro!',
        replies: [
          {
            id: 'm16-v-r1',
            label: '“Wait—is the 10% breakup penalty actually cheaper than finishing the contract?”',
            description: 'Compare future costs only, ignoring sunk cost',
            action: 'free',
          },
          {
            id: 'm16-v-r2',
            label: '“Should we try negotiating with the supplier?”',
            description: 'Explore pushing back',
            action: 'free',
          },
        ],
      },
      {
        speaker: 'hale',
        stageDirection: 'tapping the table firmly',
        text: 'The money you already spent is gone either way, kid. Only count the dollars still ahead.',
      },
    ],
  },
};

/**
 * Warmer, natural parent-child Smartphone Check-Ins for Months 6, 9, 12, 15, 18, 21, 24.
 */
export const ENHANCED_PHONE_CHECKINS: Record<number, PhoneCheckIn> = {
  6: {
    caller: 'Dad',
    conceptName: 'Profit vs. Cash Flow',
    messages: [
      {
        sender: 'Mom',
        text: 'Hi sweetheart! ❤️ Hope you and Maya are staying warm up there—it’s 74° here in Florida!',
        time: '6:12 PM',
      },
      {
        sender: 'Dad',
        text: 'Hey kid! Proud of you making it to the holidays. Quick question though—I peeked at the summary you sent: sales went UP, so why did the bank balance dip a bit?',
        time: '6:13 PM',
      },
    ],
    options: [
      {
        id: 'm6-p1',
        text: 'Honestly Dad, profit and cash aren’t the same—part of our cash went into prepaying beans and keeping stock ready.',
        trustDelta: 10,
        quality: 'correct',
        replyNote:
          'Dad: "Aha! Working capital—now that sounds like a real owner talking. Proud of you, kid!" (+10 Trust)',
      },
      {
        id: 'm6-p2',
        text: 'Costs like beans and milk are climbing fast right now, so inflation is squeezing our cash a little.',
        trustDelta: 3,
        quality: 'half',
        replyNote:
          'Dad: "Fair point—inflation is definitely real, though watch how prepaid stock ties up cash too!" (+3 Trust)',
      },
      {
        id: 'm6-p3',
        text: 'Oh, it’s just nominal vs. real numbers—technically our sales only look higher because of inflation.',
        trustDelta: -10,
        quality: 'wrong',
        replyNote:
          'Dad: "Hmm, that’s a real economic idea, sweetie, but it doesn’t explain why actual dollars left the bank account..." (-10 Trust)',
      },
    ],
  },

  9: {
    caller: 'Mom',
    conceptName: 'Rate Hikes & Consumer Demand',
    messages: [
      {
        sender: 'Mom',
        text: 'Morning honey! Your dad and I just saw on TV that the Federal Reserve finally raised interest rates.',
        time: '11:20 AM',
      },
      {
        sender: 'Mom',
        text: 'We’re trying to keep up—does a rate hike actually affect a neighborhood coffee shop like ours?',
        time: '11:21 AM',
      },
    ],
    options: [
      {
        id: 'm9-p1',
        text: 'Yes Mom—even without new debt, higher rates make customers’ credit cards and loans pricier, so they tighten up on treats like lattes.',
        trustDelta: 10,
        quality: 'correct',
        replyNote:
          'Mom: "Oh, that makes total sense! You really see the whole picture, sweetheart." (+10 Trust)',
      },
      {
        id: 'm9-p2',
        text: 'Honestly it’s barely noticeable—it’s only a quarter point and it just means the Fed thinks the economy is strong.',
        trustDelta: -10,
        quality: 'wrong',
        replyNote:
          'Dad: "Careful, kid—the Fed usually doesn’t stop at one tiny hike. Better keep an eye on customers’ budgets." (-10 Trust)',
      },
      {
        id: 'm9-p3',
        text: 'Actually it helps us in the short run—people rush to buy coffee now before prices go up even more!',
        trustDelta: -10,
        quality: 'wrong',
        replyNote:
          'Mom: "Nobody stockpiles hot lattes for next year, honey! Haha, let’s double-check that one." (-10 Trust)',
      },
    ],
  },

  12: {
    caller: 'Dad',
    conceptName: 'Nominal vs. Real Growth',
    messages: [
      {
        sender: 'Mom',
        text: 'Happy ONE-YEAR anniversary running Rewinomics: Brew 2022!! 🎉☕ We’re raising a mug to you down here!',
        time: '5:45 PM',
      },
      {
        sender: 'Dad',
        text: 'One full year! Tell me straight though: I saw revenue is up about 5% from last summer. That’s solid growth, right?',
        time: '5:46 PM',
      },
    ],
    options: [
      {
        id: 'm12-p1',
        text: 'Actually Dad, it’s softer than it looks—inflation is ~8.5%, so +5% dollars means we’re selling slightly fewer cups in real terms.',
        trustDelta: 10,
        quality: 'correct',
        replyNote:
          'Dad: "Now THAT is honest bookkeeping. You never fool yourself with nominal numbers. Love it!" (+10 Trust)',
      },
      {
        id: 'm12-p2',
        text: 'It’s decent, mostly because we nudged prices up—the real test now is keeping our regulars walking in.',
        trustDelta: 3,
        quality: 'half',
        replyNote:
          'Dad: "Good instinct! Just remember to compare that 5% against 8.5% inflation too." (+3 Trust)',
      },
      {
        id: 'm12-p3',
        text: 'Totally solid! Growing 5% while consumer confidence is at record lows means business is booming.',
        trustDelta: -10,
        quality: 'wrong',
        replyNote:
          'Dad: "Careful—when prices everywhere jump 8.5%, +5% revenue actually loses real ground..." (-10 Trust)',
      },
    ],
  },

  15: {
    caller: 'Mom',
    conceptName: 'Monetary Policy Lag',
    messages: [
      {
        sender: 'Mom',
        text: 'Hey kiddo! Hope the fall rush is picking up. Tell Maya we say hi!',
        time: '4:10 PM',
      },
      {
        sender: 'Mom',
        text: 'Quick question—the Fed has hiked rates so hard this year, so why are grocery and coffee prices STILL up over 8%?',
        time: '4:11 PM',
      },
    ],
    options: [
      {
        id: 'm15-p1',
        text: 'Rate hikes work with a delay, Mom—it usually takes a year or more for higher borrowing costs to slow spending and cool prices.',
        trustDelta: 10,
        quality: 'correct',
        replyNote:
          'Mom: "Aha, like turning a big cruise ship! That actually helps me stop stressing at the supermarket." (+10 Trust)',
      },
      {
        id: 'm15-p2',
        text: 'Because the Fed waited way too long to start hiking in the first place.',
        trustDelta: -3,
        quality: 'wrong',
        replyNote:
          'Dad: "Fair debate on timing, kid, though even after they hike, rates still take a long lag to show up in prices." (-3 Trust)',
      },
      {
        id: 'm15-p3',
        text: 'Mostly because big corporations are just using headlines as an excuse to jack up prices.',
        trustDelta: -3,
        quality: 'wrong',
        replyNote:
          'Mom: "Some companies maybe, sweetie, though rates themselves take a long time to cool an entire economy." (-3 Trust)',
      },
    ],
  },

  18: {
    caller: 'Dad',
    conceptName: 'Disinflation vs. Deflation',
    messages: [
      {
        sender: 'Mom',
        text: 'Merry almost-Christmas, sweetheart! 🎄 Are you getting any rest between shifts?',
        time: '7:05 PM',
      },
      {
        sender: 'Dad',
        text: 'Good news on the evening news—inflation finally cooled to 7.1%! So prices at the café and grocery store should start going back to 2021 levels soon, right?',
        time: '7:06 PM',
      },
    ],
    options: [
      {
        id: 'm18-p1',
        text: 'Not quite, Dad—lower inflation (disinflation) just means prices climb more slowly, not that they drop back down.',
        trustDelta: 10,
        quality: 'correct',
        replyNote:
          'Dad: "Oof, harsh truth—but I’m glad YOU know the difference before setting next year’s menu!" (+10 Trust)',
      },
      {
        id: 'm18-p2',
        text: 'Yeah, gradually! As inflation keeps cooling, prices should drift back to where they used to be.',
        trustDelta: -10,
        quality: 'wrong',
        replyNote:
          'Dad: "Wait—even at 3% inflation, prices are STILL going up 3%, just slower! Don’t cut menu prices too soon!" (-10 Trust)',
      },
      {
        id: 'm18-p3',
        text: 'They’ll only start falling once the Fed starts cutting interest rates again.',
        trustDelta: -10,
        quality: 'wrong',
        replyNote:
          'Dad: "Cutting rates speeds spending back up, kid—that wouldn’t pull prices down!" (-10 Trust)',
      },
    ],
  },

  21: {
    caller: 'Mom',
    conceptName: 'FDIC Deposit Insurance',
    messages: [
      {
        sender: 'Mom',
        text: 'Honey!! Just saw the breaking news about Silicon Valley Bank collapsing and people lining up outside banks! 😟',
        time: '2:18 PM',
      },
      {
        sender: 'Mom',
        text: 'Please tell me the coffee shop’s money is safe—should you go pull our cash out?!',
        time: '2:19 PM',
      },
    ],
    options: [
      {
        id: 'm21-p1',
        text: 'Deep breath, Mom—we’re 100% safe. FDIC insurance protects bank deposits up to $250,000, and our account is well under that.',
        trustDelta: 10,
        quality: 'correct',
        replyNote:
          'Mom: "Oh thank goodness!! You just saved my blood pressure. Tell Dad to put his shoes back off!" (+10 Trust)',
      },
      {
        id: 'm21-p2',
        text: 'We’re fine as long as the government keeps stepping in to rescue depositors like they did for SVB.',
        trustDelta: 3,
        quality: 'half',
        replyNote:
          'Dad: "True they stepped in for SVB, though our real shield is standard $250k FDIC insurance!" (+3 Trust)',
      },
      {
        id: 'm21-p3',
        text: 'Don’t worry—our local bank is smaller and more traditional, so it can’t fail like a tech bank.',
        trustDelta: -10,
        quality: 'wrong',
        replyNote:
          'Dad: "Small banks can get squeezed by high rates too, kid—FDIC deposit insurance is what actually protects us!" (-10 Trust)',
      },
    ],
  },

  24: {
    caller: 'Dad',
    conceptName: 'Cumulative Real Purchasing Power',
    messages: [
      {
        sender: 'Mom',
        text: 'TWO FULL YEARS!! 🥳☕ Sweetheart, we are SO proud of you for guiding Rewinomics: Brew 2022 through everything since July 2021!',
        time: '7:30 PM',
      },
      {
        sender: 'Dad',
        text: 'Before we open the final books together, one last question from our original letter: how do we know if our $25,000 really didn’t shrink?',
        time: '7:31 PM',
      },
    ],
    options: [
      {
        id: 'm24-p1',
        text: 'Prices rose about 12.3% over two years, so our net worth needs to beat ~$28,083 just to match the original $25,000 in real power.',
        trustDelta: 10,
        quality: 'correct',
        replyNote:
          'Dad: "Bullseye!! You really became a sharp business owner. Let’s look at the final valuation together!" (+10 Trust)',
      },
      {
        id: 'm24-p2',
        text: 'Inflation is down to 4% now, so as long as we’re above ~$26,000 we kept up with prices.',
        trustDelta: -10,
        quality: 'wrong',
        replyNote:
          'Dad: "That only counts this year’s rate, kid—two full years of inflation compounded to +12.3% (~$28,083)!" (-10 Trust)',
      },
      {
        id: 'm24-p3',
        text: 'As long as our cash balance is above the $25,000 you gave me, we’re ahead!',
        trustDelta: -10,
        quality: 'wrong',
        replyNote:
          'Dad: "Remember nominal vs. real! $25,000 in 2023 buys a lot less than $25,000 in 2021." (-10 Trust)',
      },
    ],
  },
};
