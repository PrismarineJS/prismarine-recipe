/* eslint-env mocha */
const assert = require('assert')
const RecipeItem = require('../lib/recipe_item')
const recipeLoader = require('../lib/recipe')

describe('RecipeItem', function () {
  describe('fromEnum', function () {
    it('should set metadata to null when metadata is not present', function () {
      const item = RecipeItem.fromEnum({ id: 1 })
      assert.strictEqual(item.id, 1)
      assert.strictEqual(item.metadata, null)
      assert.strictEqual(item.count, 1)
    })

    it('should preserve metadata value when metadata is present', function () {
      const item = RecipeItem.fromEnum({ id: 1, metadata: 3 })
      assert.strictEqual(item.id, 1)
      assert.strictEqual(item.metadata, 3)
      assert.strictEqual(item.count, 1)
    })

    it('should preserve metadata value of 0', function () {
      const item = RecipeItem.fromEnum({ id: 1, metadata: 0 })
      assert.strictEqual(item.id, 1)
      assert.strictEqual(item.metadata, 0)
      assert.strictEqual(item.count, 1)
    })

    it('should handle number input', function () {
      const item = RecipeItem.fromEnum(5)
      assert.strictEqual(item.id, 5)
      assert.strictEqual(item.metadata, null)
      assert.strictEqual(item.count, 1)
    })

    it('should handle null input', function () {
      const item = RecipeItem.fromEnum(null)
      assert.strictEqual(item.id, -1)
      assert.strictEqual(item.metadata, null)
      assert.strictEqual(item.count, 1)
    })

    it('should use count from object when provided', function () {
      const item = RecipeItem.fromEnum({ id: 1, metadata: 2, count: 4 })
      assert.strictEqual(item.count, 4)
    })
  })
})

describe('Recipe', function () {
  describe('computeDelta mutation', function () {
    it('should not mutate ingredient counts after recipe creation', function () {
      const registry = {
        recipes: {
          1: [{
            result: { id: 1, count: 1 },
            ingredients: [2, 3]
          }]
        }
      }
      const Recipe = recipeLoader(registry)
      const recipe = Recipe.find(1)[0]

      // Ingredients should have count of -1 (consumed)
      assert.strictEqual(recipe.ingredients[0].count, -1)
      assert.strictEqual(recipe.ingredients[1].count, -1)

      // The delta should also reflect -1 for ingredients
      const ingredientDeltas = recipe.delta.filter(d => d.id === 2 || d.id === 3)
      for (const d of ingredientDeltas) {
        assert.strictEqual(d.count, -1)
      }
    })

    it('should not mutate result count after recipe creation', function () {
      const registry = {
        recipes: {
          1: [{
            result: { id: 1, count: 2 },
            ingredients: [2]
          }]
        }
      }
      const Recipe = recipeLoader(registry)
      const recipe = Recipe.find(1)[0]

      // Result count should remain as originally set
      assert.strictEqual(recipe.result.count, 2)

      // Delta for the result should also be 2 (produced)
      const resultDelta = recipe.delta.find(d => d.id === 1)
      assert.strictEqual(resultDelta.count, 2)
    })

    it('should not mutate inShape items after recipe creation', function () {
      const registry = {
        recipes: {
          4: [{
            result: { id: 4, count: 1 },
            inShape: [[1, 2], [3, null]]
          }]
        }
      }
      const Recipe = recipeLoader(registry)
      const recipe = Recipe.find(4)[0]

      // inShape items should not have their counts modified by computeDelta
      assert.strictEqual(recipe.inShape[0][0].count, 1)
      assert.strictEqual(recipe.inShape[0][1].count, 1)
      assert.strictEqual(recipe.inShape[1][0].count, 1)
    })
  })

  describe('wildcard metadata normalization', function () {
    it('should treat metadata >= 32767 as wildcard (null)', function () {
      const registry = {
        items: {},
        recipes: {
          1: [{
            result: { id: 1, count: 1 },
            inShape: [[{ id: 17, metadata: 32767 }]]
          }]
        }
      }
      const Recipe = recipeLoader(registry)
      const recipe = Recipe.find(1)[0]

      assert.strictEqual(recipe.inShape[0][0].metadata, null)
      const ingredientDelta = recipe.delta.find(d => d.id === 17)
      assert.strictEqual(ingredientDelta.metadata, null)
    })

    it('should treat metadata as wildcard when it does not match any item variation', function () {
      const registry = {
        items: {
          17: {
            id: 17,
            name: 'log',
            variations: [
              { metadata: 0, displayName: 'Oak Wood' },
              { metadata: 1, displayName: 'Spruce Wood' },
              { metadata: 2, displayName: 'Birch Wood' },
              { metadata: 3, displayName: 'Jungle Wood' }
            ]
          }
        },
        recipes: {
          5: [{
            result: { id: 5, count: 4, metadata: 0 },
            inShape: [[{ id: 17, metadata: 12 }]]
          }]
        }
      }
      const Recipe = recipeLoader(registry)
      const recipe = Recipe.find(5)[0]

      // metadata 12 is not a valid item variation for log, so it should be null
      assert.strictEqual(recipe.inShape[0][0].metadata, null)
      const logDelta = recipe.delta.find(d => d.id === 17)
      assert.strictEqual(logDelta.metadata, null)
    })

    it('should preserve metadata when it matches a valid item variation', function () {
      const registry = {
        items: {
          35: {
            id: 35,
            name: 'wool',
            variations: [
              { metadata: 0, displayName: 'White Wool' },
              { metadata: 1, displayName: 'Orange Wool' },
              { metadata: 2, displayName: 'Magenta Wool' }
            ]
          }
        },
        recipes: {
          1: [{
            result: { id: 1, count: 1 },
            inShape: [[{ id: 35, metadata: 1 }]]
          }]
        }
      }
      const Recipe = recipeLoader(registry)
      const recipe = Recipe.find(1)[0]

      // metadata 1 is a valid variation for wool, so it should be preserved
      assert.strictEqual(recipe.inShape[0][0].metadata, 1)
    })

    it('should normalize metadata in ingredients too', function () {
      const registry = {
        items: {
          17: {
            id: 17,
            name: 'log',
            variations: [
              { metadata: 0, displayName: 'Oak Wood' },
              { metadata: 1, displayName: 'Spruce Wood' }
            ]
          }
        },
        recipes: {
          5: [{
            result: { id: 5, count: 4 },
            ingredients: [{ id: 17, metadata: 12 }]
          }]
        }
      }
      const Recipe = recipeLoader(registry)
      const recipe = Recipe.find(5)[0]

      assert.strictEqual(recipe.ingredients[0].metadata, null)
    })

    it('should preserve metadata when item has no variations', function () {
      const registry = {
        items: {
          10: { id: 10, name: 'something' }
        },
        recipes: {
          1: [{
            result: { id: 1, count: 1 },
            inShape: [[{ id: 10, metadata: 5 }]]
          }]
        }
      }
      const Recipe = recipeLoader(registry)
      const recipe = Recipe.find(1)[0]

      // No variations data, so metadata should be preserved as-is
      assert.strictEqual(recipe.inShape[0][0].metadata, 5)
    })
  })
})

describe('Recipe.find metadata filtering, outShape deltas, and multi-registry isolation', function () {
  it('filters Recipe.find by result metadata and computes outShape deltas', function () {
    const registryA = {
      items: {},
      recipes: {
        5: [
          { result: { id: 5, metadata: 0, count: 4 }, inShape: [[{ id: 17, metadata: 0 }]] },
          { result: { id: 5, metadata: 2, count: 4 }, inShape: [[{ id: 17, metadata: 2 }]] },
          { result: { id: 5, count: 4 }, inShape: [[{ id: 17, metadata: null }]] }
        ],
        354: [
          {
            result: { id: 354, count: 1 },
            inShape: [[335, 335, 335], [353, 344, 353], [296, 296, 296]],
            outShape: [[325, 325, 325], [null, null, null], [null, null, null]]
          }
        ]
      }
    }
    const registryB = {
      items: {},
      recipes: {
        5: [{ result: { id: 5, metadata: 1, count: 4 }, inShape: [[{ id: 17, metadata: 1 }]] }]
      }
    }

    const RecipeA = recipeLoader(registryA)
    const RecipeB = recipeLoader(registryB)

    // Loading registryB must not overwrite RecipeA's registry
    const birch = RecipeA.find(5, 2)
    assert.strictEqual(birch.length, 2)
    assert.deepStrictEqual(birch.map(r => r.result.metadata), [2, null])
    assert.strictEqual(RecipeB.find(5, 1).length, 1)
    assert.strictEqual(RecipeB.find(5, 2).length, 0)

    const cake = RecipeA.find(354)[0]
    const milkDelta = cake.delta.find(d => d.id === 335)
    const bucketDelta = cake.delta.find(d => d.id === 325)
    assert.strictEqual(milkDelta.count, -3)
    assert.strictEqual(bucketDelta.count, 3)
  })
})
