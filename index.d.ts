declare namespace loader {
  export type RecipeEnumItem =
    | number
    | [number, number]
    | {
        id: number
        metadata?: number | null
        count?: number
      }
    | null

  export interface RawRecipeEnumEntry {
    result: RecipeEnumItem
    inShape?: RecipeEnumItem[][]
    outShape?: RecipeEnumItem[][]
    ingredients?: RecipeEnumItem[]
  }

  export class Recipe {
    constructor (recipeEnumItem: RawRecipeEnumEntry | object)

    result: RecipeItem
    inShape: RecipeItem[][] | null
    outShape: RecipeItem[][] | null
    ingredients: RecipeItem[] | null
    delta: RecipeItem[]
    requiresTable: boolean

    static find (itemType: number, metadata?: number | null): Recipe[]
  }

  export class RecipeItem {
    constructor (id: number, metadata: number | null, count: number)

    id: number
    metadata: number | null
    count: number

    static fromEnum (itemFromRecipeEnum: RecipeEnumItem | object): RecipeItem
    static clone (recipeItem: RecipeItem): RecipeItem
  }

  export type RecipeConstructor = typeof Recipe
  export type RecipeItemConstructor = typeof RecipeItem

  export interface RecipeClasses {
    Recipe: RecipeConstructor
    RecipeItem: RecipeItemConstructor
  }
}

declare function loader (registryOrVersion: string | object): loader.RecipeClasses
export = loader
