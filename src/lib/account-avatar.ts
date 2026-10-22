import type { UserButton } from '@clerk/nextjs'
import type { ComponentProps } from 'react'
import { blobatarUri } from 'blobatar/uri'

type UserButtonAppearance = NonNullable<ComponentProps<typeof UserButton>['appearance']>

export function getAccountAvatarAppearance(
  userId: string | null | undefined,
  hasImage: boolean | undefined,
  compact = false,
): UserButtonAppearance {
  const size = compact ? '1.75rem' : '2rem'

  // An unresolved account must keep Clerk's loading state. Uploaded and social
  // photos stay under Clerk's control, including after a photo/account change.
  if (!userId || hasImage !== false) {
    return { elements: { userButtonAvatarBox: { width: size, height: size } } }
  }

  // The opaque ID is hashed locally; it is never sent to an avatar endpoint or
  // included as SVG text. Clerk IDs are case-sensitive, unlike display names.
  const uri = blobatarUri(userId, { background: 'circle', normalize: false })
  const fallback = {
    backgroundImage: `url("${uri}")`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    '& > *': { visibility: 'hidden' as const },
  }

  return {
    elements: {
      userButtonAvatarBox: { ...fallback, width: size, height: size },
      // Only the current-user preview has this ID. Unqualified previews belong
      // to other signed-in accounts and must retain their own avatars.
      userPreviewAvatarContainer__userButton: {
        '& .cl-userPreviewAvatarBox': fallback,
      },
    },
  }
}
