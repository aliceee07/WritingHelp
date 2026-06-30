import type { GameProject, Project } from "../domain/types";

export interface CharacterReferenceImpact {
  removedCharacterCount: number;
  storyBlockCount: number;
  storyBlockReferenceCount: number;
  mapPointCount: number;
  mapPointReferenceCount: number;
}

function isGameProject(project: Project): project is GameProject {
  return Boolean((project as GameProject).game);
}

export function countCharacterReferenceImpact(
  project: Project,
  characterIds: Iterable<string>
): CharacterReferenceImpact {
  const ids = new Set(characterIds);
  if (!ids.size) {
    return {
      removedCharacterCount: 0,
      storyBlockCount: 0,
      storyBlockReferenceCount: 0,
      mapPointCount: 0,
      mapPointReferenceCount: 0
    };
  }

  let storyBlockCount = 0;
  let storyBlockReferenceCount = 0;
  for (const block of project.storyBlocks) {
    const refs = block.characters.filter((characterId) => ids.has(characterId));
    if (refs.length) {
      storyBlockCount += 1;
      storyBlockReferenceCount += refs.length;
    }
  }

  let mapPointCount = 0;
  let mapPointReferenceCount = 0;
  if (isGameProject(project)) {
    for (const map of project.game.world.maps) {
      for (const point of map.points) {
        const refs = point.relatedCharacterIds.filter((characterId) => ids.has(characterId));
        if (refs.length) {
          mapPointCount += 1;
          mapPointReferenceCount += refs.length;
        }
      }
    }
  }

  return {
    removedCharacterCount: ids.size,
    storyBlockCount,
    storyBlockReferenceCount,
    mapPointCount,
    mapPointReferenceCount
  };
}

/** Remove character IDs from every reference location checked by validateWorkspaceDocument. */
export function cascadeRemoveCharacterReferences(
  project: Project,
  characterIds: Iterable<string>
): void {
  const ids = new Set(characterIds);
  if (!ids.size) return;

  for (const block of project.storyBlocks) {
    block.characters = block.characters.filter((characterId) => !ids.has(characterId));
  }

  if (isGameProject(project)) {
    for (const map of project.game.world.maps) {
      for (const point of map.points) {
        point.relatedCharacterIds = point.relatedCharacterIds.filter(
          (characterId) => !ids.has(characterId)
        );
      }
    }
  }
}
