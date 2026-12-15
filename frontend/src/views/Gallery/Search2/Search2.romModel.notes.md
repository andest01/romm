# Search2.romModel notes

`Search2RomModel = Partial<SimpleRomSchema> & Pick<SimpleRomSchema, "id">`: a rom is anything with an `id`.

## Why it has a file to itself

"I want one file for one central type -- the actual rom type that makes the design 'indifferent'. That calls it out and helps me remember it." "This is a bad file that will raise eyebrows but it will force the subject to be broached, which serves me."

## The core challenge

"We will make it _indifferent_ to the shape at hand, but we also need to ensure that the consequence of what we're trying to do (show roms with more than just IDs on them -- but names, images, etc) also work. that's a core challenge of this feature. I'm aiming to remove the slop but use AI."

- The store never names the concrete rom shape; it is generic over `TRomModel extends Search2RomModel`.
- Each renderer declares the `Pick` of the rom it needs. `strictTemplates` then proves that a slim rom still renders names and covers.
- Covers need the provider blobs `useCoverArt` reads (`ss_metadata`, `gamelist_metadata`, `launchbox_metadata`), so a cover renderer's `Pick` includes them.
- This is the alternative to a `fields` query param, which gantoine turned down (#5798). A generic root store avoids touching the 44 files that read the full rom.
