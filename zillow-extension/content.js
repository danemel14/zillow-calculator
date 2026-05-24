console.log('🏠 Zillow Calculator loaded');

// Function to extract property data from Zillow page
function extractPropertyData() {
  console.log('🔍 Starting data extraction...');
  
  const data = {
    address: '',
    price: 0,
    bedrooms: 0,
    bathrooms: 0,
    squareFeet: 0,
    yearBuilt: 0,
    propertyType: 'Single Family',
    estimatedRent: 0,
    propertyTax: 0,
    insurance: 0,
    hoaFees: 0,
    mortgageInsurance: 0,
    maintenance: 0,
    utilities: {
      electricity: 0,
      water: 0,
      gas: 0,
      internet: 0,
      trash: 0,
      other: 0
    },
    monthlyPaymentBreakdown: {
      estimatedMonthlyPayment: 0,
      principalAndInterest: 0,
      mortgageInsurance: 0,
      propertyTaxes: 0,
      homeInsurance: 0,
      hoaFees: 0,
      utilities: 0,
      utilitiesNotIncluded: false
    },
    monthlyBills: [],
    rentalIncome: 0,
    url: window.location.href
  };

  try {
    // Extract price - try multiple selectors
    const priceSelectors = [
      '[data-testid="price"]',
      '.price',
      '.home-summary-row .summary-value',
      '.price-container .price',
      '.price-container span',
      '[class*="price"]',
      '.summary-value',
      'span[data-testid="price"]',
      '.ds-price'
    ];
    
    for (const selector of priceSelectors) {
      const element = document.querySelector(selector);
      if (element) {
        const text = element.textContent.trim();
        const match = text.match(/[\$,\d]+/);
        if (match) {
          data.price = parseInt(match[0].replace(/[$,]/g, ''));
          console.log('Found price:', data.price);
          break;
        }
      }
    }

    // Extract address - look for the main address in the page
    const addressSelectors = [
      'h1[data-testid="address"]',
      '.ds-address',
      '.address',
      '[data-testid="address"]',
      '.home-summary-row .summary-key',
      // Look for address in the main content area
      'h1',
      '.property-address',
      '.listing-address'
    ];
    
    for (const selector of addressSelectors) {
      const element = document.querySelector(selector);
      if (element) {
        const text = element.textContent.trim();
        // Check if it looks like an address (contains street number and city)
        if (text.match(/\d+\s+\w+\s+\w+/) && text.includes(',')) {
          data.address = text;
          console.log('Found address:', data.address);
          break;
        }
      }
    }

    // Extract property details from various sections
    const allText = document.body.textContent;
    const normalizedText = allText.replace(/\s+/g, ' ').trim();
    const allTextLower = allText.toLowerCase();
    const parseMonthlyAmountAfterLabel = (labelPattern) => {
      const match = normalizedText.match(new RegExp(`${labelPattern}\\s*:?\\s*\\$([\\d,]+)`, 'i'));
      return match ? parseInt(match[1].replace(/,/g, '')) : null;
    };
    const getFrequencyFromContext = (context = '') => {
      if (/(?:\/\s*yr|per\s+year|annual|annually|yearly|\byr\b|\byear\b)/i.test(context)) return 'annual';
      if (/(?:\/\s*mo|per\s+month|monthly|\bmo\b|\bmonth\b)/i.test(context)) return 'monthly';
      return 'monthly';
    };
    const toMonthlyAmount = (amount, frequency) => frequency === 'annual' ? amount / 12 : amount;
    const parseAmountWithFrequencyAfterLabel = (labelPattern) => {
      const match = normalizedText.match(new RegExp(`${labelPattern}\\s*:?\\s*\\$?([\\d,]+)([^$]{0,50})`, 'i'));
      if (!match) return null;
      return {
        amount: parseInt(match[1].replace(/,/g, '')),
        frequency: getFrequencyFromContext(match[2] || '')
      };
    };
    const parseHoaFee = () => {
      const labelFirst = parseAmountWithFrequencyAfterLabel('HOA\\s*(?:fees?)?');
      if (labelFirst) return labelFirst;

      const amountFirst = normalizedText.match(/\$([\d,]+)\s*(\/\s*mo|\/\s*yr|per\s+month|per\s+year|monthly|annual|annually|yearly|\bmo\b|\byr\b|\bmonth\b|\byear\b)?\s+HOA/i);
      if (!amountFirst) return null;
      return {
        amount: parseInt(amountFirst[1].replace(/,/g, '')),
        frequency: getFrequencyFromContext(amountFirst[2] || '')
      };
    };
    
    // Extract bedrooms - look for "beds" pattern, be more specific
    const bedPatterns = [
      /(\d+)\s*beds?/i,
      /Bedrooms:\s*(\d+)/i,
      /(\d+)\s*bedrooms?/i
    ];
    
    for (const pattern of bedPatterns) {
      const bedMatch = allText.match(pattern);
      if (bedMatch) {
        const bedCount = parseInt(bedMatch[1]);
        // Make sure it's a reasonable number (not a ZIP code)
        if (bedCount > 0 && bedCount <= 20) {
          data.bedrooms = bedCount;
          console.log('Found bedrooms:', data.bedrooms);
          break;
        }
      }
    }
    
    // Extract bathrooms - look for "baths" pattern
    const bathMatch = allText.match(/(\d+(?:\.\d+)?)\s*baths?/i);
    if (bathMatch) {
      data.bathrooms = parseFloat(bathMatch[1]);
      console.log('Found bathrooms:', data.bathrooms);
    }
    
    // Extract square feet - look for "sqft" pattern
    const sqftMatch = allText.match(/(\d{1,3}(?:,\d{3})*)\s*sq\s*ft/i);
    if (sqftMatch) {
      data.squareFeet = parseInt(sqftMatch[1].replace(/,/g, ''));
      console.log('Found square feet:', data.squareFeet);
    }
    
    // Extract year built - look for "Built in" pattern, be more specific
    const yearPatterns = [
      /Built\s+in\s+(\d{4})/i,
      /Year\s+built:\s*(\d{4})/i,
      /(\d{4})\s*Built/i
    ];
    
    for (const pattern of yearPatterns) {
      const yearMatch = allText.match(pattern);
      if (yearMatch) {
        const year = parseInt(yearMatch[1]);
        // Make sure it's a reasonable year
        if (year >= 1800 && year <= 2025) {
          data.yearBuilt = year;
          console.log('Found year built:', data.yearBuilt);
          break;
        }
      }
    }

    // Extract estimated rent from Rent Zestimate - try multiple patterns
    const rentPatterns = [
      /Rent\s+Zestimate®\s*\$([\d,]+)\/mo/i,
      /Rent\s+Zestimate®\s*\$([\d,]+)/i,
      /Estimated\s+rent[:\s]*\$([\d,]+)/i,
      /Rental\s+estimate[:\s]*\$([\d,]+)/i
    ];
    
    for (const pattern of rentPatterns) {
      const rentMatch = allText.match(pattern);
      if (rentMatch) {
        data.estimatedRent = parseInt(rentMatch[1].replace(/,/g, ''));
        data.rentalIncome = data.estimatedRent;
        console.log('Found rent estimate:', data.estimatedRent);
        break;
      }
    }

    // Extract property tax from annual tax amount - look for the actual tax data
    const taxPatterns = [
      /Annual\s+tax\s+amount:\s*\$([\d,]+)/i,
      /Property\s+taxes[:\s]*\$([\d,]+)/i,
      /Tax\s+assessed\s+value[:\s]*\$([\d,]+)/i
    ];
    
    for (const pattern of taxPatterns) {
      const taxMatch = allText.match(pattern);
      if (taxMatch) {
        data.propertyTax = parseInt(taxMatch[1].replace(/,/g, ''));
        console.log('Found property tax:', data.propertyTax);
        break;
      }
    }

    // Extract HOA fees and respect whether Zillow labels them monthly or annually.
    const hoaFee = parseHoaFee();
    if (hoaFee) {
      const monthlyHoaFee = toMonthlyAmount(hoaFee.amount, hoaFee.frequency);
      data.hoaFees = monthlyHoaFee * 12;
      data.monthlyPaymentBreakdown.hoaFees = Math.round(monthlyHoaFee);
      console.log('Found HOA fees:', data.hoaFees);
    }

    // Extract insurance from monthly payment breakdown
    const insurancePatterns = [
      /Home\s+insurance[:\s]*\$([\d,]+)/i,
      /Insurance[:\s]*\$([\d,]+)/i,
      /Property\s+insurance[:\s]*\$([\d,]+)/i
    ];
    
    for (const pattern of insurancePatterns) {
      const insuranceMatch = allText.match(pattern);
      if (insuranceMatch) {
        data.insurance = parseInt(insuranceMatch[1].replace(/,/g, '')) * 12; // Convert monthly to annual
        console.log('Found insurance:', data.insurance);
        break;
      }
    }

    // Extract Zillow's monthly payment breakdown when present.
    const estimatedMonthlyPayment = parseMonthlyAmountAfterLabel('Estimated\\s+monthly\\s+payment');
    const principalAndInterest = parseMonthlyAmountAfterLabel('Principal\\s*(?:&|and)\\s*interest');
    const mortgageInsurance = parseMonthlyAmountAfterLabel('Mortgage\\s+insurance');
    const monthlyPropertyTaxes = parseMonthlyAmountAfterLabel('Property\\s+taxes?');
    const monthlyHomeInsurance = parseMonthlyAmountAfterLabel('Home\\s+insurance');
    const monthlyHoaFeeBreakdown = parseAmountWithFrequencyAfterLabel('HOA\\s+fees?');
    const monthlyHoaFees = monthlyHoaFeeBreakdown
      ? toMonthlyAmount(monthlyHoaFeeBreakdown.amount, monthlyHoaFeeBreakdown.frequency)
      : null;
    const monthlyUtilities = parseMonthlyAmountAfterLabel('Utilities');
    const utilitiesNotIncluded = /Utilities\s+Not\s+included/i.test(normalizedText);

    if (estimatedMonthlyPayment !== null) data.monthlyPaymentBreakdown.estimatedMonthlyPayment = estimatedMonthlyPayment;
    if (principalAndInterest !== null) data.monthlyPaymentBreakdown.principalAndInterest = principalAndInterest;
    if (mortgageInsurance !== null) {
      data.monthlyPaymentBreakdown.mortgageInsurance = mortgageInsurance;
      data.mortgageInsurance = mortgageInsurance * 12;
    }
    if (monthlyPropertyTaxes !== null) {
      data.monthlyPaymentBreakdown.propertyTaxes = monthlyPropertyTaxes;
      data.propertyTax = monthlyPropertyTaxes * 12;
    }
    if (monthlyHomeInsurance !== null) {
      data.monthlyPaymentBreakdown.homeInsurance = monthlyHomeInsurance;
      data.insurance = monthlyHomeInsurance * 12;
    }
    if (monthlyHoaFees !== null) {
      data.monthlyPaymentBreakdown.hoaFees = monthlyHoaFees;
      data.hoaFees = monthlyHoaFees * 12;
    }
    if (monthlyUtilities !== null) {
      data.monthlyPaymentBreakdown.utilities = monthlyUtilities;
      data.utilities.other = monthlyUtilities;
    }
    data.monthlyPaymentBreakdown.utilitiesNotIncluded = utilitiesNotIncluded;

    data.monthlyBills = [
      { label: 'Estimated monthly payment', amount: data.monthlyPaymentBreakdown.estimatedMonthlyPayment },
      { label: 'Principal & interest', amount: data.monthlyPaymentBreakdown.principalAndInterest },
      { label: 'Mortgage insurance', amount: data.monthlyPaymentBreakdown.mortgageInsurance },
      { label: 'Property taxes', amount: data.monthlyPaymentBreakdown.propertyTaxes },
      { label: 'Home insurance', amount: data.monthlyPaymentBreakdown.homeInsurance },
      { label: 'HOA fees', amount: data.monthlyPaymentBreakdown.hoaFees },
      {
        label: 'Utilities',
        amount: data.monthlyPaymentBreakdown.utilities,
        note: utilitiesNotIncluded ? 'Not included' : ''
      }
    ];

    // Calculate realistic estimates for missing data
    if (data.price === 0) {
      data.price = 350000;
    }
    
    if (data.bedrooms === 0) data.bedrooms = 3;
    if (data.bathrooms === 0) data.bathrooms = 2;
    if (data.squareFeet === 0) data.squareFeet = 1500;
    if (data.yearBuilt === 0) data.yearBuilt = 2000;
    
    // Keep Zillow-extracted bills, but leave missing financial fields at 0 so users can enter their own.
    if (data.estimatedRent === 0) data.rentalIncome = 0;
    
    console.log('✅ Extracted detailed data:', data);
    return data;
    
  } catch (error) {
    console.error('❌ Error extracting data:', error);
    return null;
  }
}

// Make function available globally for debugging
window.extractZillowData = extractPropertyData;

// Auto-extract data when page loads
document.addEventListener('DOMContentLoaded', function() {
  console.log('Auto-extracting data...');
  extractPropertyData();
});

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('📨 Received message from popup:', request);
  
  if (request.action === 'extractData') {
    console.log('🔍 Extracting data in response to popup request...');
    const data = extractPropertyData();
    
    if (data) {
      console.log('✅ Sending data back to popup:', data);
      sendResponse({ success: true, data: data });
    } else {
      console.log('❌ Failed to extract data');
      sendResponse({ success: false, error: 'Failed to extract data' });
    }
  }
  
  // Return true to indicate we will send a response asynchronously
  return true;
}); 