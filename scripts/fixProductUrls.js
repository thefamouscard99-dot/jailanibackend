require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('../models/Product');
const cloudinary = require('../config/cloudinary');

async function fixProductUrls() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('âœ… Connected to MongoDB\n');

    // Get all products with local URLs
    const products = await Product.find({
      'mediaUrls': { $regex: 'localhost|/uploads/' }
    });

    console.log(`ðŸ“Š Found ${products.length} products with broken local URLs\n`);

    if (products.length === 0) {
      console.log('âœ… All products already have Cloudinary URLs!');
      await mongoose.disconnect();
      return;
    }

    console.log('ðŸ” Looking for matching files in Cloudinary...\n');

    let fixed = 0;
    let failed = 0;

    for (const product of products) {
      console.log(`ðŸ“ Processing: "${product.title}"`);
      
      try {
        // Search Cloudinary for files that might match this product
        // Get all files from jailani-cards/products folder
        const resources = await cloudinary.search
          .expression(`folder:jailani-cards/products AND tags:${product._id}`)
          .max_results(100)
          .execute();

        if (resources.resources && resources.resources.length > 0) {
          // Found matching files in Cloudinary
          const newUrls = resources.resources.map(r => r.secure_url);
          
          await Product.findByIdAndUpdate(product._id, {
            mediaUrls: newUrls,
            mediaPublicIds: resources.resources.map(r => r.public_id)
          });

          console.log(`   âœ… Updated with ${newUrls.length} Cloudinary images\n`);
          fixed++;
        } else {
          // No files found with product ID tag
          // List files in Cloudinary and show them so user can manually map
          console.log(`   âš ï¸  No matching files found (Product may need manual upload)\n`);
          failed++;
        }
      } catch (error) {
        console.error(`   âŒ Error:`, error.message, '\n');
        failed++;
      }
    }

    console.log('\nðŸ“Š Summary:');
    console.log(`   âœ… Products fixed: ${fixed}`);
    console.log(`   âŒ Products failed: ${failed}`);
    console.log(`   ðŸ“Œ Total attempted: ${products.length}\n`);

    if (failed > 0) {
      console.log('ðŸ“Œ Next Steps:');
      console.log('   1. Go to: https://cloudinary.com/console/media_library');
      console.log('   2. Check the "jailani-cards/products" folder');
      console.log('   3. For each product, upload media files manually and tag them with product ID');
      console.log('   4. Or re-run this script after manual uploads\n');
    }

    await mongoose.disconnect();
  } catch (error) {
    console.error('âŒ Fatal Error:', error.message);
    process.exit(1);
  }
}

fixProductUrls();
