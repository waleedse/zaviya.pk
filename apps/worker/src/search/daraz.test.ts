import { describe, expect, it } from 'vitest'
import { parseDaraz } from './parsers.js'

describe('parseDaraz', () => {
  it('keeps name, price, list price, stock, picture and a clean link', () => {
    const out = parseDaraz(
      [
        { itemId: '512345', name: 'Dell Core i5 2nd Generation | 4GB Ram', brandName: 'Dell', price: '28000', originalPrice: '35000', inStock: true, image: 'https://static-01.daraz.pk/p/a.jpg', itemUrl: '//www.daraz.pk/products/dell-i5-i512345.html?search=1&spm=x' },
        { itemId: 77, name: 'Lenovo Chromebook 100e', brandName: 'No Brand', price: 14000, inStock: false, itemUrl: '//www.daraz.pk/products/lenovo-i77.html' },
        { itemId: 1, name: '', price: '100', itemUrl: '//www.daraz.pk/products/x.html' },
        { itemId: 2, name: 'Free gift', price: '0', itemUrl: '//www.daraz.pk/products/y.html' },
      ],
      'laptops',
    )
    expect(out).toHaveLength(2)
    expect(out[0]).toMatchObject({ handle: 'dz-512345', brand: 'Dell', pricePkr: 28000, listPricePkr: 35000, inStock: true, productType: 'laptops', url: 'https://www.daraz.pk/products/dell-i5-i512345.html' })
    expect(out[1]).toMatchObject({ handle: 'dz-77', brand: undefined, pricePkr: 14000, listPricePkr: null, inStock: false })
  })
})
