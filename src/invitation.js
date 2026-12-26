import source from '../content/invitation.md?raw'
import { parseInvitation } from './parseInvitation.js'

export const { headline, chapters, labels, audience } = parseInvitation(source)
