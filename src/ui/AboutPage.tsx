import { forgetsText } from './levels/words.ts';
import { Screen } from './levels/Screen.tsx';
import { howLongKept } from './forgets.ts';
import { useSettings } from './settings.ts';

const CODE = 'https://github.com/jjwinskill/the-long-count';

/**
 * What this is, what it isn't, and who made what's in it. Everything it says about gambling has its
 * source in `docs/research/`: how often a perfect counter loses in counting-math.md, and where to
 * get help in gambling-help.md.
 */
export function AboutPage() {
  const { reduceMotion } = useSettings();
  return (
    <Screen
      place="kitchen"
      above="The Long Count"
      title="About this game"
      reduceMotion={reduceMotion}
      next={
        <a className="key key-gold" href="./">
          To the title
        </a>
      }
    >
      <div className="about">
        <section aria-labelledby="about-what">
          <h2 id="about-what">What it is</h2>
          <p>
            A game that teaches you to count cards at blackjack, in a story set in the 1960s. The
            people and the casinos in it are made up. The counting is real.
          </p>
          <p>It’s free. It has no ads, and it doesn’t track you.</p>
        </section>
        <section aria-labelledby="about-money">
          <h2 id="about-money">There’s no real money in it</h2>
          <p>Nothing here can be won, lost or bought.</p>
        </section>
        <section aria-labelledby="about-edge">
          <h2 id="about-edge">Counting wins slowly, and not every time</h2>
          <p>
            It gives you a small edge over a very long run. Somebody who never makes a mistake is
            still behind after 100 hands almost half the time. After 10,000 hands it’s still one
            time in four at the best tables, and more than one in three with six decks.
          </p>
          <p>It’s a skill to enjoy, and no way to pay the rent.</p>
        </section>
        <section aria-labelledby="about-help">
          <h2 id="about-help">If gambling is causing trouble</h2>
          <p>
            In the United States, call or text <a href="tel:+18006973738">1-800-MY-RESET</a>{' '}
            (1-800-697-3738), or{' '}
            <a href="https://www.ncpgambling.org/help-treatment/">chat with them online</a>. It’s
            the National Problem Gambling Helpline: free, confidential, and there day and night.
            It’s for families and friends too.
          </p>
          <p>
            Anywhere else, <a href="https://www.gamblingtherapy.org/">Gambling Therapy</a> has free
            advice and support online.
          </p>
        </section>
        <section aria-labelledby="about-saved">
          <h2 id="about-saved">Your game</h2>
          <p>
            It’s saved in this browser and nowhere else. Clear the browser’s data, and it’s gone.
          </p>
          {forgetsText(howLongKept()).map((line) => (
            <p key={line}>{line}</p>
          ))}
        </section>
        <section aria-labelledby="about-who">
          <h2 id="about-who">Who made what</h2>
          <ul>
            <li>
              <a href="?sounds">The sounds</a> are real recordings, and each has its author and
              license beside it.
            </li>
            <li>
              The typefaces are Besley, by the Besley Project Authors, and Barlow Condensed, by the
              Barlow Project Authors. Both are under the{' '}
              <a href="font-licenses.txt">SIL Open Font License</a>.
            </li>
            <li>
              <a href={CODE}>The game’s own code</a> is open to everybody, under the MIT license. It
              stands on React, PixiJS and <a href="licenses.md">a few others</a>.
            </li>
          </ul>
        </section>
      </div>
    </Screen>
  );
}
