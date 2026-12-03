import { describe, expect, it } from 'vitest'
import { categorize } from '@zaviya/shared'

describe('laptop accessories are not laptops', () => {
  const acc = [
    ['DELL Wireless Mouse 2.4GHz High-Speed | Optical Precision | Laptop, PC & DVR', 'Electronics > Computer accessories > Keyboards & mice'],
    ['Asus ROG Gladius III Classic Asymmetrical Gaming Mouse', 'Electronics > Computer accessories > Keyboards & mice'],
    ['Wool Laptop Sleeve (5) By Upcycling Farm', 'Electronics > Computer accessories > Other accessories'],
    ['Baseus Mesh Portable Laptop Stand - Gray', 'Electronics > Computer accessories > Other accessories'],
    ['Targus 16" Crave Laptop Backpack', 'Electronics > Computer accessories > Other accessories'],
    ['WiWU Pilot Sleeve-Laptop Sleeve with Handle for 13-16 Inch Laptops', 'Electronics > Computer accessories > Other accessories'],
    ['Acer 16GB DDR5 Laptop Memory 5600MHz', 'Electronics > Computer accessories > Storage & memory'],
    ['Targus Business Notebook Roller', 'Electronics > Computer accessories > Other accessories'],
    ['Horse Mini Notebook – Handy Notepad for Quick Notes & Ideas', 'Stationery & books > Stationery'],
  ] as const
  for (const [title, want] of acc) it(title, () => expect(categorize(title, 'Laptops')).toBe(want))

  const laptops = [
    ['Dell Latitude 5570, Core i5 6th generation, 8GB DDR4 Ram, 256GB SSD Drive, 15.6" Led Display', 'Electronics > Laptops > Everyday & business'],
    ['Cor I3 3rd Generation laptop 4GB ram 320Gb HDD mix Brand laptop with charging Adopter+Bag Free', 'Electronics > Laptops > Everyday & business'],
    ['Lenovo ThinkPad T450 Ultra Book, Core i5 5th generation, 8GB DDR3 Ram, 500GB Hard Drive', 'Electronics > Laptops > Everyday & business'],
    ['Apple MacBook Air 13 inch M4 16GB 256GB', 'Electronics > Laptops > MacBooks'],
    ['Lenovo N23 Chromebook - 4gb/16gb - Play Store Supported - Longer Laptop Computer', 'Electronics > Laptops > Everyday & business'],
  ] as const
  for (const [title, want] of laptops) it(title, () => expect(categorize(title, '')).toBe(want))
})
