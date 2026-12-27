import { useState } from 'react';
import { copyText } from '../../../shared/hooks';
import { say } from '../../../shared/say';
import { shareFile } from '../../../shared/share';
import { listOf, type OwnDeck } from '../decks';

/** A deck's list, copied or sent on. */
export function useCopy(d: OwnDeck | undefined) {
  const [copied, setCopied] = useState(false);
  return {
    copied,
    copy: () => {
      if (d) void copyText(listOf(d).text).then((ok) => { if (!ok) { say('The list could not be copied'); return; } setCopied(true); window.setTimeout(() => setCopied(false), 1800); });
    },
    share: () => { if (d) { const { text, fileName } = listOf(d); void shareFile(new File([text], fileName, { type: 'text/plain' })); } },
  };
}
