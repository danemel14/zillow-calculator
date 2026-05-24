// Enhanced popup script with full calculator functionality

/*
PROPERTY TAX CALCULATION EXPLANATION:
When you enter a tax rate percentage (e.g., 1%), the calculation works as follows:
1. Convert percentage to decimal: 1% = 0.01
2. Calculate annual tax: $189,000 × 0.01 = $1,890/year
3. Convert to monthly: $1,890 ÷ 12 = $157.50/month
4. Round to nearest dollar: $158/month

This is mathematically correct - 1% of $189,000 is indeed $1,890 annually, which equals $158 monthly.
*/

document.addEventListener('DOMContentLoaded', function() {
  const extractBtn = document.getElementById('extractBtn');
  const updateDataBtn = document.getElementById('updateDataBtn');
  const exportBtn = document.getElementById('exportBtn');
  const status = document.getElementById('status');
  const dataPreview = document.getElementById('dataPreview');
  const calculatorSection = document.getElementById('calculatorSection');
  
  // Global variables
  let extractedData = null;
  let calculationResults = null;
  let useCalculatorPaymentEstimate = false;
  const FIXED_CLOSING_COST_RATE = 0.05;

  function parseDollarAmount(inputValue) {
    if (!inputValue || inputValue.trim() === '') return 0;
    const cleanValue = inputValue.replace(/[$,]/g, '').replace(/\D+$/, '');
    return parseInt(cleanValue) || 0;
  }

  function setCurrencyInputValue(id, value) {
    const input = document.getElementById(id);
    if (input) {
      input.value = Math.round(value || 0).toLocaleString();
    }
  }
  
  // Tab switching functionality
  function showTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
      tab.classList.remove('active');
    });
    document.querySelectorAll('.tab').forEach(tab => {
      tab.classList.remove('active');
    });
    
    // Show selected tab
    document.getElementById(tabName + '-tab').classList.add('active');
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
  }

  // Add event listeners for tab switching
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', function() {
      const tabName = this.getAttribute('data-tab');
      showTab(tabName);
    });
  });

  // Purchase type toggle functionality
  function setupPurchaseTypeToggle() {
    const purchaseType = document.getElementById('purchaseType');
    const loanFields = document.getElementById('loanFields');
    const assumeLoanFields = document.getElementById('assumeLoanFields');
    const secondLoanFields = document.getElementById('secondLoanFields');
    
    console.log('Setting up purchase type toggle:', {
      purchaseType: !!purchaseType,
      loanFields: !!loanFields,
      assumeLoanFields: !!assumeLoanFields,
      secondLoanFields: !!secondLoanFields
    });
    
    if (purchaseType) {
      // Set initial state based on default selection (Loan)
      loanFields.style.display = 'block';
      assumeLoanFields.style.display = 'none';
      secondLoanFields.style.display = 'none';
      
      purchaseType.addEventListener('change', function() {
        console.log('Purchase type changed to:', this.value);
        
        if (this.value === 'cash') {
          console.log('Hiding loan fields for cash purchase');
          loanFields.style.display = 'none';
          loanFields.style.visibility = 'hidden';
          assumeLoanFields.style.display = 'none';
          assumeLoanFields.style.visibility = 'hidden';
          secondLoanFields.style.display = 'none';
          secondLoanFields.style.visibility = 'hidden';
        } else if (this.value === 'dual') {
          console.log('Showing dual financing fields');
          loanFields.style.display = 'none';
          loanFields.style.visibility = 'hidden';
          assumeLoanFields.style.display = 'block';
          assumeLoanFields.style.visibility = 'visible';
          secondLoanFields.style.display = 'block';
          secondLoanFields.style.visibility = 'visible';
          
          // Trigger dual closing costs calculation if auto-calc is enabled
          setTimeout(() => {
            const autoDualClosingCosts = document.getElementById('autoDualClosingCosts');
            if (autoDualClosingCosts && autoDualClosingCosts.checked) {
              calculateDualClosingCosts();
            }
          }, 100);
        } else {
          console.log('Showing regular loan fields');
          loanFields.style.display = 'block';
          loanFields.style.visibility = 'visible';
          assumeLoanFields.style.display = 'none';
          assumeLoanFields.style.visibility = 'hidden';
          secondLoanFields.style.display = 'none';
          secondLoanFields.style.visibility = 'hidden';
          
          // Trigger regular closing costs calculation if auto-calc is enabled
          setTimeout(() => {
            const autoClosingCosts = document.getElementById('autoClosingCosts');
            if (autoClosingCosts && autoClosingCosts.checked) {
              calculateClosingCosts();
            }
          }, 100);
        }
      });
    }
  }

  // Setup purchase type toggle on DOM load
  document.addEventListener('DOMContentLoaded', setupPurchaseTypeToggle);

  // Add event listener for tax percentage in data preview
  document.addEventListener('input', function(e) {
    if (e.target.id === 'input-tax-percentage') {
      calculatePropertyTaxFromDataPreview();
      updateEstimatedPaymentPreview();
      return;
    }

    const paymentPreviewInputIds = [
      'input-price',
      'input-tax',
      'input-insurance',
      'input-hoa',
      'input-mortgage-insurance',
      'input-utilities-other',
      'downPaymentPercent',
      'interestRate',
      'loanTerm'
    ];

    if (paymentPreviewInputIds.includes(e.target.id)) {
      if (e.target.id === 'downPaymentPercent' || e.target.id === 'interestRate' || e.target.id === 'loanTerm') {
        useCalculatorPaymentEstimate = true;
      }
      if (e.target.id === 'input-price') {
        calculatePropertyTaxFromDataPreview();
        calculateClosingCosts();
      }
      updateEstimatedPaymentPreview();
    }
  });

  // Add event listeners for closing costs auto-calculation
  document.addEventListener('change', function(e) {
    if (e.target.id === 'autoClosingCosts') {
      const closingCostsFields = document.getElementById('closingCostsFields');
      const closingCostsInput = document.getElementById('closingCosts');
      
      if (e.target.checked) {
        closingCostsFields.style.display = 'block';
        closingCostsInput.disabled = true;
        closingCostsInput.style.backgroundColor = '#f5f5f5';
        calculateClosingCosts();
      } else {
        closingCostsFields.style.display = 'none';
        closingCostsInput.disabled = false;
        closingCostsInput.style.backgroundColor = '';
      }
    }
    
    if (e.target.id === 'autoDualClosingCosts') {
      const dualClosingCostsFields = document.getElementById('dualClosingCostsFields');
      const dualClosingCostsInput = document.getElementById('dualClosingCosts');
      
      if (e.target.checked) {
        dualClosingCostsFields.style.display = 'block';
        dualClosingCostsInput.disabled = true;
        dualClosingCostsInput.style.backgroundColor = '#f5f5f5';
        calculateDualClosingCosts();
      } else {
        dualClosingCostsFields.style.display = 'none';
        dualClosingCostsInput.disabled = false;
        dualClosingCostsInput.style.backgroundColor = '';
      }
    }

    if (e.target.id === 'autoAssumptionFee') {
      const assumptionFeeInput = document.getElementById('assumptionFee');
      
      if (e.target.checked) {
        assumptionFeeInput.disabled = true;
        assumptionFeeInput.style.backgroundColor = '#f5f5f5';
        calculateAssumptionFee();
      } else {
        assumptionFeeInput.disabled = false;
        assumptionFeeInput.style.backgroundColor = '';
      }
    }

    if (e.target.id === 'autoSecondLoanFee') {
      const secondLoanFeeInput = document.getElementById('secondLoanFee');
      
      if (e.target.checked) {
        secondLoanFeeInput.disabled = true;
        secondLoanFeeInput.style.backgroundColor = '#f5f5f5';
        calculateSecondLoanFee();
      } else {
        secondLoanFeeInput.disabled = false;
        secondLoanFeeInput.style.backgroundColor = '';
      }
    }
  });

  // Add event listeners for closing costs calculation inputs
  document.addEventListener('input', function(e) {
    if (e.target.id === 'closingCostPercent' || e.target.id === 'baseClosingCosts' || e.target.id === 'downPaymentPercent') {
      calculateClosingCosts();
    }
    if (e.target.id === 'dualClosingCostPercent' || e.target.id === 'dualBaseClosingCosts') {
      calculateDualClosingCosts();
    }
    if (e.target.id === 'existingLoanBalance') {
      const autoAssumptionFee = document.getElementById('autoAssumptionFee');
      if (autoAssumptionFee && autoAssumptionFee.checked) {
        calculateAssumptionFee();
      }
      calculateSuggestedDownPayment();
    }
    if (e.target.id === 'secondLoanAmount') {
      const autoSecondLoanFee = document.getElementById('autoSecondLoanFee');
      if (autoSecondLoanFee && autoSecondLoanFee.checked) {
        calculateSecondLoanFee();
      }
      calculateSuggestedDownPayment();
    }
    if (e.target.id === 'assumptionFee' || e.target.id === 'secondLoanFee' || e.target.id === 'dualClosingCosts') {
      calculateSuggestedDownPayment();
    }
  });

  // Function to calculate property tax from percentage
  function calculatePropertyTaxFromPercentage() {
    if (!extractedData || !extractedData.price) return;
    
    const taxPercentageInput = document.getElementById('taxPercentage');
    const propertyTaxInput = document.getElementById('propertyTax');
    
    if (taxPercentageInput && propertyTaxInput) {
      const taxRate = parseFloat(taxPercentageInput.value) / 100;
      const calculatedTax = extractedData.price * taxRate;
      propertyTaxInput.value = Math.round(calculatedTax);
    }
  }

  // Function to calculate property tax from data preview percentage field
  // Converts annual tax rate percentage to monthly tax amount
  // Example: 1% of $189,000 = $1,890/year = $158/month
  function calculatePropertyTaxFromDataPreview() {
    if (!extractedData || !extractedData.price) return;
    
    const taxPercentageInput = document.getElementById('input-tax-percentage');
    const propertyTaxInput = document.getElementById('input-tax');
    
    if (taxPercentageInput && propertyTaxInput) {
      const inputValue = taxPercentageInput.value;
      const parsedTaxPercent = parseFloat(inputValue);
      if (!inputValue || isNaN(parsedTaxPercent) || parsedTaxPercent <= 0) return;

      const taxRate = parsedTaxPercent / 100;
      const previewPrice = parseDollarAmount(document.getElementById('input-price')?.value || '') || extractedData.price;
      const calculatedTax = previewPrice * taxRate; // Annual tax amount
      const monthlyTax = Math.round(calculatedTax / 12); // Convert to monthly
      
      // Debug logging
      console.log('Property Tax Calculation Debug:', {
        inputValue: inputValue,
        parsedValue: parseFloat(inputValue),
        taxRate: taxRate,
        propertyPrice: previewPrice,
        calculatedAnnualTax: calculatedTax,
        calculatedMonthlyTax: monthlyTax,
        expectedMonthlyFor1Percent: Math.round(previewPrice * 0.01 / 12)
      });
      
      propertyTaxInput.value = monthlyTax.toLocaleString(); // Display monthly amount
      
      // Show helpful status message for first calculation
      if (inputValue && parseFloat(inputValue) > 0) {
        const annualAmount = calculatedTax.toLocaleString();
        const monthlyAmount = monthlyTax.toLocaleString();
        console.log(`Tax calculation: ${inputValue}% of $${previewPrice.toLocaleString()} = $${annualAmount}/year = $${monthlyAmount}/month`);
      }
    }
  }

  function updateEstimatedPaymentPreview() {
    const priceInput = document.getElementById('input-price');
    const estimatedPaymentInput = document.getElementById('input-estimated-monthly-payment');
    const principalInterestInput = document.getElementById('input-principal-interest');
    if (!priceInput || !estimatedPaymentInput || !principalInterestInput) return;

    const price = parseDollarAmount(priceInput.value);
    const downPaymentPercent = (parseFloat(document.getElementById('downPaymentPercent')?.value) || 0) / 100;
    const interestRate = (parseFloat(document.getElementById('interestRate')?.value) || 0) / 100;
    const loanTerm = parseFloat(document.getElementById('loanTerm')?.value) || 30;
    const originalPayment = extractedData?.originalPaymentEstimate;
    const isOriginalPrice = originalPayment?.price > 0 && Math.abs(price - originalPayment.price) < 1;

    if (!useCalculatorPaymentEstimate && isOriginalPrice && originalPayment?.estimatedMonthlyPayment > 0) {
      setCurrencyInputValue('input-principal-interest', originalPayment.principalAndInterest || 0);
      setCurrencyInputValue('input-estimated-monthly-payment', originalPayment.estimatedMonthlyPayment);
      if (extractedData) {
        extractedData.monthlyPaymentBreakdown = {
          ...(extractedData.monthlyPaymentBreakdown || {}),
          estimatedMonthlyPayment: Math.round(originalPayment.estimatedMonthlyPayment),
          principalAndInterest: Math.round(originalPayment.principalAndInterest || 0)
        };
      }
      return;
    }

    const loanAmount = price * (1 - downPaymentPercent);
    const principalAndInterest = !useCalculatorPaymentEstimate && originalPayment?.price > 0 && originalPayment?.principalAndInterest > 0
      ? originalPayment.principalAndInterest * (price / originalPayment.price)
      : loanAmount > 0
      ? calculateMonthlyPayment(loanAmount, interestRate / 12, loanTerm * 12)
      : 0;

    const monthlyTax = parseDollarAmount(document.getElementById('input-tax')?.value || '');
    const monthlyInsurance = parseDollarAmount(document.getElementById('input-insurance')?.value || '');
    const monthlyHoa = parseDollarAmount(document.getElementById('input-hoa')?.value || '');
    const monthlyMortgageInsurance = parseDollarAmount(document.getElementById('input-mortgage-insurance')?.value || '');
    const monthlyUtilities = parseDollarAmount(document.getElementById('input-utilities-other')?.value || '');
    const estimatedPayment = principalAndInterest + monthlyTax + monthlyInsurance + monthlyHoa + monthlyMortgageInsurance + monthlyUtilities;

    setCurrencyInputValue('input-principal-interest', principalAndInterest);
    setCurrencyInputValue('input-estimated-monthly-payment', estimatedPayment);

    if (extractedData) {
      extractedData.monthlyPaymentBreakdown = {
        ...(extractedData.monthlyPaymentBreakdown || {}),
        estimatedMonthlyPayment: Math.round(estimatedPayment),
        principalAndInterest: Math.round(principalAndInterest)
      };
    }
  }

  // Function to calculate closing costs for regular loan
  function calculateClosingCosts() {
    if (!extractedData || !extractedData.price) return;

    const previewPrice = parseDollarAmount(document.getElementById('input-price')?.value || '') || extractedData.price;
    const totalClosingCosts = previewPrice * FIXED_CLOSING_COST_RATE;
    
    const closingCostsInput = document.getElementById('closingCosts');
    if (closingCostsInput) {
      closingCostsInput.value = Math.round(totalClosingCosts);
    }

    const closingCostPercentInput = document.getElementById('closingCostPercent');
    if (closingCostPercentInput) {
      closingCostPercentInput.value = FIXED_CLOSING_COST_RATE * 100;
    }

    const baseClosingCostsInput = document.getElementById('baseClosingCosts');
    if (baseClosingCostsInput) {
      baseClosingCostsInput.value = 0;
    }
  }

  // Function to calculate closing costs for dual financing
  function calculateDualClosingCosts() {
    if (!extractedData || !extractedData.price) return;
    
    const existingLoanBalance = parseFloat(document.getElementById('existingLoanBalance').value) || 0;
    const secondLoanAmount = parseFloat(document.getElementById('secondLoanAmount').value) || 0;
    const dualClosingCostPercent = parseFloat(document.getElementById('dualClosingCostPercent').value) / 100;
    const dualBaseClosingCosts = parseFloat(document.getElementById('dualBaseClosingCosts').value) || 0;
    
    const totalLoanAmount = existingLoanBalance + secondLoanAmount;
    const percentageCosts = totalLoanAmount * dualClosingCostPercent;
    const totalClosingCosts = percentageCosts + dualBaseClosingCosts;
    
    const dualClosingCostsInput = document.getElementById('dualClosingCosts');
    if (dualClosingCostsInput) {
      dualClosingCostsInput.value = Math.round(totalClosingCosts);
    }
  }

  // Function to calculate assumption fee from editable preset assumptions
  function calculateAssumptionFee() {
    if (!extractedData || !extractedData.price) return;
    
    const existingLoanBalance = parseFloat(document.getElementById('existingLoanBalance').value) || 0;
    const assumptionFeePercent = 0.005;
    const assumptionFeeMin = 500;
    const assumptionFeeMax = 1500;
    if (existingLoanBalance <= 0) {
      const assumptionFeeInput = document.getElementById('assumptionFee');
      if (assumptionFeeInput) assumptionFeeInput.value = 0;
      return;
    }

    const percentageFee = existingLoanBalance * assumptionFeePercent;
    const cappedFee = assumptionFeeMax > 0 ? Math.min(percentageFee, assumptionFeeMax) : percentageFee;
    const assumptionFee = Math.max(cappedFee, assumptionFeeMin);
    
    const assumptionFeeInput = document.getElementById('assumptionFee');
    if (assumptionFeeInput) {
      assumptionFeeInput.value = assumptionFee;
    }
  }

  // Function to calculate second loan fee from editable preset assumptions
  function calculateSecondLoanFee() {
    if (!extractedData || !extractedData.price) return;
    
    const secondLoanAmount = parseFloat(document.getElementById('secondLoanAmount').value) || 0;
    const originationRate = 0.02;
    const secondLoanFee = secondLoanAmount * originationRate;
    
    const secondLoanFeeInput = document.getElementById('secondLoanFee');
    if (secondLoanFeeInput) {
      secondLoanFeeInput.value = Math.round(secondLoanFee);
    }
  }

  // Function to calculate suggested down payment for dual financing
  function calculateSuggestedDownPayment() {
    if (!extractedData || !extractedData.price) return;
    
    const existingLoanBalance = parseFloat(document.getElementById('existingLoanBalance').value) || 0;
    const secondLoanAmount = parseFloat(document.getElementById('secondLoanAmount').value) || 0;
    const assumptionFee = parseFloat(document.getElementById('assumptionFee').value) || 0;
    const secondLoanFee = parseFloat(document.getElementById('secondLoanFee').value) || 0;
    const dualClosingCosts = parseFloat(document.getElementById('dualClosingCosts').value) || 0;
    
    // Calculate the gap between property price and total loans
    const totalLoans = existingLoanBalance + secondLoanAmount;
    const gap = extractedData.price - totalLoans;
    
    // Add fees to the gap to get suggested down payment
    const suggestedDownPayment = gap + assumptionFee + secondLoanFee + dualClosingCosts;
    
    const dualDownPaymentInput = document.getElementById('dualDownPayment');
    if (dualDownPaymentInput && dualDownPaymentInput.value === '') {
      dualDownPaymentInput.value = Math.round(suggestedDownPayment);
    }
  }

  // Function to update data display with extracted data
  function updateDataDisplay(data) {
    if (!data) return;
    
    // Update property price if available
    if (data.price) {
      const priceInput = document.getElementById('propertyPrice');
      if (priceInput) {
        priceInput.value = data.price;
      }
    }
    
    // Auto-calculate property tax if percentage calculation is enabled
    calculatePropertyTaxFromPercentage();
    calculateClosingCosts();
  }

  // Extract data from current Zillow page
  extractBtn.addEventListener('click', async function() {
    extractBtn.disabled = true;
    extractBtn.textContent = 'Extracting...';
    showStatus('Extracting data from Zillow page...', 'loading');
    
    try {
      // Get the active tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      // Check if we're on a Zillow page
      if (!tab.url.includes('zillow.com')) {
        showStatus('Please navigate to a Zillow property page first', 'error');
        return;
      }
      
      // Try to send message to content script, with fallback
      let response;
      try {
        response = await chrome.tabs.sendMessage(tab.id, { action: 'extractData' });
      } catch (error) {
        // If content script isn't loaded, inject it manually
        console.log('Content script not loaded, injecting manually...');
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['content.js']
        });
        
        // Wait a moment for script to load
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Try again
        response = await chrome.tabs.sendMessage(tab.id, { action: 'extractData' });
      }
      
      if (response && response.success && response.data) {
        extractedData = response.data;
        useCalculatorPaymentEstimate = false;
        // Update the display with extracted data
        updateDataDisplay(extractedData);
        
        // Auto-calculate property tax if percentage option is enabled
        calculatePropertyTaxFromPercentage();
        
        showStatus('✅ Data extracted successfully!', 'success');
        showDataPreview(extractedData);
      } else {
        // Fallback: try to extract data directly from the page
        console.log('Trying fallback extraction...');
        try {
          const fallbackData = await extractDataDirectly(tab.id);
          if (fallbackData) {
            extractedData = fallbackData;
            useCalculatorPaymentEstimate = false;
            // Update the display with extracted data
            updateDataDisplay(extractedData);
            
            // Auto-calculate property tax if percentage option is enabled
            calculatePropertyTaxFromPercentage();
            
            showStatus('✅ Data extracted successfully! (fallback method)', 'success');
            showDataPreview(extractedData);
          } else {
            showStatus('❌ Failed to extract data. Please try again.', 'error');
          }
        } catch (fallbackError) {
          showStatus('❌ Failed to extract data. Please try again.', 'error');
        }
      }
      
    } catch (error) {
      console.error('Error extracting data:', error);
      showStatus('❌ Error: ' + error.message, 'error');
    } finally {
      extractBtn.disabled = false;
      extractBtn.textContent = 'Extract Property Data';
    }
  });

  // Update data button event listener
  updateDataBtn.addEventListener('click', function() {
    if (!extractedData) {
      showStatus('Please extract data first', 'error');
      return;
    }

    // Update extracted data with edited values from the input fields
    extractedData.price = parseDollarAmount(document.getElementById('input-price').value);
    extractedData.estimatedRent = parseDollarAmount(document.getElementById('input-rent').value);
    extractedData.propertyTax = parseDollarAmount(document.getElementById('input-tax').value) * 12; // Convert monthly to annual
    extractedData.insurance = parseDollarAmount(document.getElementById('input-insurance').value) * 12; // Convert monthly to annual
    extractedData.hoaFees = parseDollarAmount(document.getElementById('input-hoa').value) * 12; // Convert monthly to annual
    extractedData.mortgageInsurance = parseDollarAmount(document.getElementById('input-mortgage-insurance')?.value || '') * 12; // Convert monthly to annual
    extractedData.maintenance = parseDollarAmount(document.getElementById('input-maintenance').value) * 12; // Convert monthly to annual
    extractedData.utilities = extractedData.utilities || {};
    extractedData.utilities.electricity = parseDollarAmount(document.getElementById('input-electricity').value);
    extractedData.utilities.water = parseDollarAmount(document.getElementById('input-water').value);
    extractedData.utilities.gas = parseDollarAmount(document.getElementById('input-gas').value);
    extractedData.utilities.internet = parseDollarAmount(document.getElementById('input-internet').value);
    extractedData.utilities.trash = parseDollarAmount(document.getElementById('input-trash').value);
    extractedData.utilities.other = parseDollarAmount(document.getElementById('input-utilities-other')?.value || '');
    calculateClosingCosts();
    
    extractedData.monthlyPaymentBreakdown = {
      ...(extractedData.monthlyPaymentBreakdown || {}),
      estimatedMonthlyPayment: parseDollarAmount(document.getElementById('input-estimated-monthly-payment')?.value || ''),
      principalAndInterest: parseDollarAmount(document.getElementById('input-principal-interest')?.value || ''),
      mortgageInsurance: Math.round(extractedData.mortgageInsurance / 12),
      propertyTaxes: Math.round(extractedData.propertyTax / 12),
      homeInsurance: Math.round(extractedData.insurance / 12),
      hoaFees: Math.round(extractedData.hoaFees / 12),
      utilities: extractedData.utilities.other || 0
    };
    
    // Update rental income to match estimated rent
    extractedData.rentalIncome = extractedData.estimatedRent;

    // Debug logging
    console.log('Updated data:', {
      price: extractedData.price,
      rent: extractedData.estimatedRent,
      propertyTax: extractedData.propertyTax,
      insurance: extractedData.insurance,
      hoaFees: extractedData.hoaFees,
      maintenance: extractedData.maintenance,
      utilities: extractedData.utilities
    });

    showStatus('✅ Data updated!', 'success');
    
    // Auto-calculate with updated data
    setTimeout(() => {
      calculateInvestment();
    }, 500);
  });

  // Export button event listener
  exportBtn.addEventListener('click', function() {
    if (!extractedData || !calculationResults) {
      showStatus('Please calculate investment first', 'error');
      return;
    }
    
    exportToCSV();
  });



  // Export to CSV function
  function exportToCSV() {
    const purchaseType = document.getElementById('purchaseType').value;
    const downPaymentPercent = parseFloat(document.getElementById('downPaymentPercent').value);
    const interestRate = parseFloat(document.getElementById('interestRate').value);
    const loanTerm = parseFloat(document.getElementById('loanTerm').value);
    const isCashPurchase = purchaseType === 'cash';
    const isDualFinancing = purchaseType === 'dual';
    
    // Get assumption details if applicable
    let existingLoanBalance = 0, existingInterestRate = 0, remainingTerm = 0, assumptionFee = 0;
    if (isDualFinancing) {
      existingLoanBalance = parseFloat(document.getElementById('existingLoanBalance').value) || 0;
      existingInterestRate = parseFloat(document.getElementById('existingInterestRate').value) || 0;
      remainingTerm = parseFloat(document.getElementById('remainingTerm').value) || 0;
      assumptionFee = parseFloat(document.getElementById('assumptionFee').value) || 0;
    }
    
    // Get second loan details if dual financing
    let secondLoanAmount = 0, secondInterestRate = 0, secondLoanTerm = 0, secondLoanFee = 0, dualClosingCosts = 0;
    if (isDualFinancing) {
      secondLoanAmount = parseFloat(document.getElementById('secondLoanAmount').value) || 0;
      secondInterestRate = parseFloat(document.getElementById('secondInterestRate').value) || 0;
      secondLoanTerm = parseFloat(document.getElementById('secondLoanTerm').value) || 0;
      secondLoanFee = parseFloat(document.getElementById('secondLoanFee').value) || 0;
      dualClosingCosts = parseFloat(document.getElementById('dualClosingCosts').value) || 0;
    }
    
    // Get closing costs for regular loan
    const closingCosts = parseFloat(document.getElementById('closingCosts').value) || 0;
    const paymentBreakdown = extractedData.monthlyPaymentBreakdown || {};
    const formatCurrency = (value) => `$${Math.round(value || 0).toLocaleString()}`;
    const section = (title) => ['', '', '', title];
    const row = (label, value, notes = '') => [label, value, notes];
    
    // Create CSV content
    const csvContent = [
      ['Zillow Investment Analysis', '', '', ''],
      ['Generated', new Date().toLocaleString(), '', ''],
      ['Property URL', extractedData.url || 'N/A', '', ''],
      ['', '', '', ''],
      ['Metric', 'Value', 'Notes'],
      ['', '', ''],

      // Property Details
      section('PROPERTY DETAILS'),
      row('Address', extractedData.address || 'Not found'),
      row('Price', formatCurrency(extractedData.price)),
      row('Bedrooms', extractedData.bedrooms),
      row('Bathrooms', extractedData.bathrooms),
      row('Square Feet', extractedData.squareFeet.toLocaleString()),
      row('Year Built', extractedData.yearBuilt),
      ['', '', ''],
      
      section('ZILLOW PAYMENT ESTIMATE'),
      row('Estimated Monthly Payment', formatCurrency(paymentBreakdown.estimatedMonthlyPayment)),
      row('Principal & Interest', formatCurrency(paymentBreakdown.principalAndInterest)),
      row('Mortgage Insurance', formatCurrency(paymentBreakdown.mortgageInsurance)),
      row('Property Taxes', formatCurrency(paymentBreakdown.propertyTaxes || extractedData.propertyTax / 12)),
      row('Home Insurance', formatCurrency(paymentBreakdown.homeInsurance || extractedData.insurance / 12)),
      row('HOA Fees', formatCurrency(paymentBreakdown.hoaFees || extractedData.hoaFees / 12)),
      row('Utilities', paymentBreakdown.utilitiesNotIncluded ? 'Not included' : formatCurrency(paymentBreakdown.utilities || extractedData.utilities.other || 0)),
      ['', '', ''],
      
      // Purchase Information
      section('PURCHASE INFORMATION'),
      row('Purchase Type', isCashPurchase ? 'Cash Purchase' : (isDualFinancing ? 'Dual Financing' : 'Loan Purchase')),
      row('Total Investment', formatCurrency(calculationResults.downPayment)),
      ['', '', ''],
    ];

    // Add dual financing details if applicable
    if (isDualFinancing) {
      csvContent.push(
        section('DUAL FINANCING DETAILS'),
        row('Existing Loan Balance', formatCurrency(existingLoanBalance), 'First loan / assumed loan'),
        row('Existing Interest Rate', `${existingInterestRate}%`),
        row('Remaining Term', `${remainingTerm} years`),
        row('Assumption Fee', formatCurrency(assumptionFee)),
        row('Second Loan Amount', formatCurrency(secondLoanAmount)),
        row('Second Interest Rate', `${secondInterestRate}%`),
        row('Second Loan Term', `${secondLoanTerm} years`),
        row('Second Loan Fee', formatCurrency(secondLoanFee)),
        row('Total Monthly Payment', formatCurrency(calculationResults.monthlyPayment)),
        row('Total Loan Amount', formatCurrency(calculationResults.loanAmount)),
        row('Total Closing Costs', formatCurrency(dualClosingCosts)),
        ['', '', '']
      );
    }
    // Only add loan information for new loan purchases
    else if (!isCashPurchase) {
      csvContent.push(
        section('LOAN INFORMATION'),
        row('Down Payment %', `${downPaymentPercent}%`),
        row('Interest Rate %', `${interestRate}%`),
        row('Loan Term', `${loanTerm} years`),
        row('Down Payment', formatCurrency(calculationResults.downPayment)),
        row('Loan Amount', formatCurrency(calculationResults.loanAmount)),
        row('Monthly Payment', formatCurrency(calculationResults.monthlyPayment)),
        row('Closing Costs', formatCurrency(closingCosts)),
        ['', '', '']
      );
    }
    
    // Add monthly expenses
    csvContent.push(
      section('MONTHLY EXPENSES'),
      row('Property Tax', formatCurrency(extractedData.propertyTax / 12)),
      row('Insurance', formatCurrency(extractedData.insurance / 12)),
      row('Mortgage Insurance', formatCurrency((extractedData.mortgageInsurance || 0) / 12)),
      row('HOA Fees', formatCurrency(extractedData.hoaFees / 12)),
      row('Maintenance', formatCurrency(extractedData.maintenance / 12)),
      row('Electricity', formatCurrency(extractedData.utilities.electricity)),
      row('Water', formatCurrency(extractedData.utilities.water)),
      row('Gas', formatCurrency(extractedData.utilities.gas)),
      row('Internet', formatCurrency(extractedData.utilities.internet)),
      row('Trash', formatCurrency(extractedData.utilities.trash)),
      row('Other Utilities', formatCurrency(extractedData.utilities.other || 0)),
      row('Total Monthly Expenses', formatCurrency(calculationResults.monthlyBreakdown.totalExpenses)),
      ['', '', '']
    );
    
    // Add income & cash flow
    csvContent.push(
      section('INCOME & CASH FLOW'),
      row('Monthly Rental Income', formatCurrency(extractedData.estimatedRent)),
      row('Monthly Cash Flow', formatCurrency(calculationResults.monthlyCashFlow)),
      row('Annual Cash Flow', formatCurrency(calculationResults.annualCashFlow)),
      ['', '', '']
    );
    
    // Add investment metrics
    csvContent.push(
      section('INVESTMENT METRICS'),
      row('Investment Grade', calculationResults.investmentGrade.grade),
      row('Cash-on-Cash ROI', `${calculationResults.cashOnCashROI.toFixed(2)}%`),
      row('Cap Rate', `${calculationResults.capRate.toFixed(2)}%`),
      row('1% Rule', `${calculationResults.onePercentRule.toFixed(2)}%`)
    );
    
    csvContent.push(
      ['', '', ''],
      section('NOTES'),
      row('Analysis Date', new Date().toLocaleDateString()),
      row('Property URL', extractedData.url || 'N/A')
    );

    const escapeHtmlCell = (cell) => {
      const value = cell === null || cell === undefined ? '' : String(cell);
      return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    };

    const spreadsheetHtml = `
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body {
              font-family: Arial, sans-serif;
            }
            table {
              border-collapse: collapse;
              table-layout: fixed;
              width: 920px;
            }
            col.metric {
              width: 260px;
            }
            col.value {
              width: 220px;
            }
            col.notes {
              width: 440px;
            }
            td {
              border: 1px solid #d9d9d9;
              padding: 7px 10px;
              font-size: 12px;
              vertical-align: top;
              white-space: normal;
              mso-number-format: "\\@";
            }
            .title {
              background: #1a73e8;
              color: #ffffff;
              font-size: 18px;
              font-weight: bold;
            }
            .header {
              background: #eaf2ff;
              font-weight: bold;
            }
            .section {
              background: #f3f6fb;
              color: #1a73e8;
              font-weight: bold;
              text-transform: uppercase;
            }
            .label {
              font-weight: bold;
            }
          </style>
        </head>
        <body>
          <table>
            <colgroup>
              <col class="metric">
              <col class="value">
              <col class="notes">
            </colgroup>
            ${csvContent.map((csvRow, index) => {
              const normalizedRow = csvRow.length === 4 ? [csvRow[3], '', ''] : csvRow;
              const [metric = '', value = '', notes = ''] = normalizedRow;
              const isTitle = index === 0;
              const isHeader = metric === 'Metric' && value === 'Value';
              const isSection = !metric && !value && notes;
              const rowClass = isTitle ? 'title' : isHeader ? 'header' : isSection ? 'section' : '';
              const metricClass = metric && !isTitle && !isHeader ? 'label' : '';

              return `
                <tr class="${rowClass}">
                  <td class="${metricClass}">${escapeHtmlCell(isSection ? notes : metric)}</td>
                  <td>${escapeHtmlCell(isSection ? '' : value)}</td>
                  <td>${escapeHtmlCell(isSection ? '' : notes)}</td>
                </tr>
              `;
            }).join('')}
          </table>
        </body>
      </html>
    `;

    // Create and download the file
    const blob = new Blob([spreadsheetHtml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    // Create filename with property address
    const address = extractedData.address ? extractedData.address.split(',')[0].replace(/[^a-zA-Z0-9]/g, '_') : 'property';
    let purchaseTypeText;
    if (isCashPurchase) purchaseTypeText = 'cash';
    else if (isDualFinancing) purchaseTypeText = 'dual';
    else purchaseTypeText = 'loan';
    
    const filename = `investment_analysis_${address}_${purchaseTypeText}_${new Date().toISOString().split('T')[0]}.xls`;
    
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showStatus('✅ CSV exported successfully!', 'success');
  }

  // Calculate investment metrics
  function calculateInvestment() {
    if (!extractedData) {
      showStatus('Please extract data first', 'error');
      return;
    }

    const purchaseType = document.getElementById('purchaseType').value;
    const downPaymentPercent = parseFloat(document.getElementById('downPaymentPercent').value) / 100;
    const interestRate = parseFloat(document.getElementById('interestRate').value) / 100;
    const loanTerm = parseFloat(document.getElementById('loanTerm').value);
    const closingCosts = parseFloat(document.getElementById('closingCosts').value) || 0;

    // Validate inputs
    if (isNaN(downPaymentPercent) || downPaymentPercent <= 0 || downPaymentPercent >= 1) {
      showStatus('❌ Invalid down payment percentage', 'error');
      return;
    }
    if (isNaN(interestRate) || interestRate < 0 || interestRate > 1) {
      showStatus('❌ Invalid interest rate', 'error');
      return;
    }
    if (isNaN(loanTerm) || loanTerm <= 0) {
      showStatus('❌ Invalid loan term', 'error');
      return;
    }

    // Debug logging for loan calculation inputs
    console.log('Loan Calculation Debug Inputs:', {
      purchaseType: purchaseType,
      downPaymentPercent: downPaymentPercent,
      downPaymentPercentRaw: document.getElementById('downPaymentPercent').value,
      interestRate: interestRate,
      interestRateRaw: document.getElementById('interestRate').value,
      loanTerm: loanTerm,
      loanTermRaw: document.getElementById('loanTerm').value,
      closingCosts: closingCosts,
      closingCostsRaw: document.getElementById('closingCosts').value,
      propertyPrice: extractedData.price
    });

    let downPayment, loanAmount, monthlyPayment;

    if (purchaseType === 'cash') {
      // Cash purchase scenario
      downPayment = extractedData.price + closingCosts;
      loanAmount = 0;
      monthlyPayment = 0;
    } else if (purchaseType === 'dual') {
      // Dual financing scenario - assume existing loan + second mortgage
      const existingLoanBalance = parseFloat(document.getElementById('existingLoanBalance').value) || 0;
      const existingInterestRate = parseFloat(document.getElementById('existingInterestRate').value) / 100 || 0;
      const remainingTerm = parseFloat(document.getElementById('remainingTerm').value) || 30;
      const assumptionFee = parseFloat(document.getElementById('assumptionFee').value) || 0;

      // Validate dual financing inputs
      if (existingLoanBalance <= 0) {
        showStatus('❌ Invalid existing loan balance', 'error');
        return;
      }
      if (isNaN(existingInterestRate) || existingInterestRate < 0 || existingInterestRate > 1) {
        showStatus('❌ Invalid existing interest rate', 'error');
        return;
      }
      if (isNaN(remainingTerm) || remainingTerm <= 0) {
        showStatus('❌ Invalid remaining term', 'error');
        return;
      }
      
      const secondLoanAmount = parseFloat(document.getElementById('secondLoanAmount').value) || 0;
      const secondInterestRate = parseFloat(document.getElementById('secondInterestRate').value) / 100 || 0;
      const secondLoanTerm = parseFloat(document.getElementById('secondLoanTerm').value) || 30;
      const secondLoanFee = parseFloat(document.getElementById('secondLoanFee').value) || 0;
      const dualClosingCosts = parseFloat(document.getElementById('dualClosingCosts').value) || 0;
      const dualDownPayment = parseFloat(document.getElementById('dualDownPayment').value) || 0;

      // Validate second loan inputs
      if (secondLoanAmount <= 0) {
        showStatus('❌ Invalid second loan amount', 'error');
        return;
      }
      if (isNaN(secondInterestRate) || secondInterestRate < 0 || secondInterestRate > 1) {
        showStatus('❌ Invalid second loan interest rate', 'error');
        return;
      }
      if (isNaN(secondLoanTerm) || secondLoanTerm <= 0) {
        showStatus('❌ Invalid second loan term', 'error');
        return;
      }
      
      // Calculate monthly payments for both loans
      const existingMonthlyInterestRate = existingInterestRate / 12;
      const existingTotalPayments = remainingTerm * 12;
      const existingMonthlyPayment = calculateMonthlyPayment(existingLoanBalance, existingMonthlyInterestRate, existingTotalPayments);
      
      const secondMonthlyInterestRate = secondInterestRate / 12;
      const secondTotalPayments = secondLoanTerm * 12;
      const secondMonthlyPayment = calculateMonthlyPayment(secondLoanAmount, secondMonthlyInterestRate, secondTotalPayments);
      
      // Total monthly payment is sum of both loans
      monthlyPayment = existingMonthlyPayment + secondMonthlyPayment;
      
      // Total loan amount is sum of both loans
      loanAmount = existingLoanBalance + secondLoanAmount;
      
      // Down payment is the specified amount plus all fees
      downPayment = dualDownPayment + assumptionFee + secondLoanFee + dualClosingCosts;
    } else {
      // New loan scenario
      downPayment = extractedData.price * downPaymentPercent + closingCosts;
      loanAmount = extractedData.price - (extractedData.price * downPaymentPercent);
      const monthlyInterestRate = interestRate / 12;
      const totalPayments = loanTerm * 12;
      const extractedPrincipalAndInterest = parseDollarAmount(document.getElementById('input-principal-interest')?.value || '') ||
        extractedData.monthlyPaymentBreakdown?.principalAndInterest ||
        0;
      monthlyPayment = !useCalculatorPaymentEstimate && extractedPrincipalAndInterest > 0
        ? extractedPrincipalAndInterest
        : calculateMonthlyPayment(loanAmount, monthlyInterestRate, totalPayments);
      
      // Debug logging for new loan calculation
      console.log('New Loan Calculation Debug:', {
        propertyPrice: extractedData.price,
        downPaymentPercent: downPaymentPercent,
        downPayment: downPayment,
        loanAmount: loanAmount,
        interestRate: interestRate,
        monthlyInterestRate: monthlyInterestRate,
        loanTerm: loanTerm,
        totalPayments: totalPayments,
        monthlyPayment: monthlyPayment,
        usingExtractedPrincipalAndInterest: !useCalculatorPaymentEstimate && extractedPrincipalAndInterest > 0,
        extractedPrincipalAndInterest: extractedPrincipalAndInterest,
        closingCosts: closingCosts,
        // Additional validation
        isLoanAmountValid: loanAmount > 0,
        isMonthlyRateValid: monthlyInterestRate > 0 && monthlyInterestRate < 1,
        isTotalPaymentsValid: totalPayments > 0
      });
    }

    // Calculate monthly operating expenses using REAL extracted data
    const monthlyPropertyTax = extractedData.propertyTax / 12;
    const monthlyInsurance = extractedData.insurance / 12;
    const monthlyMortgageInsurance = (extractedData.mortgageInsurance || 0) / 12;
    const monthlyMaintenance = extractedData.maintenance / 12;
    const monthlyHoaFees = extractedData.hoaFees / 12;

    // Calculate total utilities from extracted data
    const totalMonthlyUtilities = Object.values(extractedData.utilities || {}).reduce((sum, val) => sum + val, 0);

    // Calculate total monthly expenses (mortgage + operating expenses)
    const totalMonthlyExpenses = monthlyPayment + monthlyPropertyTax + monthlyInsurance + monthlyMortgageInsurance + monthlyMaintenance + monthlyHoaFees + totalMonthlyUtilities;

    // Calculate cash flow using ACTUAL rental income
    const monthlyCashFlow = extractedData.estimatedRent - totalMonthlyExpenses;
    const annualCashFlow = monthlyCashFlow * 12;

    // Calculate ROI metrics using REAL data
    const annualRent = extractedData.estimatedRent * 12;
    const annualOperatingExpenses = (monthlyPropertyTax + monthlyInsurance + monthlyMortgageInsurance + monthlyMaintenance + monthlyHoaFees + totalMonthlyUtilities) * 12;
    const netOperatingIncome = annualRent - annualOperatingExpenses;
    
    // Cap Rate = NOI / Property Value
    const capRate = (netOperatingIncome / extractedData.price) * 100;
    
    // Cash-on-Cash ROI = Annual Cash Flow / Down Payment
    const cashOnCashROI = (annualCashFlow / downPayment) * 100;

    // Calculate 1% rule (monthly rent should be 1% of purchase price)
    const onePercentRule = (extractedData.estimatedRent / extractedData.price) * 100;

    // Calculate break-even analysis
    const breakEvenRent = totalMonthlyExpenses;
    const rentCoverageRatio = extractedData.estimatedRent / breakEvenRent;

    // Investment grade assessment
    const investmentGrade = assessInvestmentGrade({
      cashOnCashROI,
      capRate,
      onePercentRule,
      monthlyCashFlow
    });

    // Store results
    calculationResults = {
      // Purchase details
      purchaseType,
      downPayment,
      loanAmount,
      monthlyPayment,
      
      // Cash flow
      monthlyCashFlow,
      annualCashFlow,
      
      // ROI metrics
      cashOnCashROI,
      capRate,
      netOperatingIncome,
      
      // Break-even analysis
      breakEvenRent,
      rentCoverageRatio,
      
      onePercentRule,
      
      // Investment assessment
      investmentGrade,
      
      // Monthly breakdown using REAL data
      monthlyBreakdown: {
        rent: extractedData.estimatedRent,
        mortgage: monthlyPayment,
        propertyTax: monthlyPropertyTax,
        insurance: monthlyInsurance,
        mortgageInsurance: monthlyMortgageInsurance,
        maintenance: monthlyMaintenance,
        hoaFees: monthlyHoaFees,
        utilities: totalMonthlyUtilities,
        totalExpenses: totalMonthlyExpenses
      }
    };

    // Show results
    showResults(calculationResults);
    
    // Switch to results tab
    showTab('results');
  }

  // Test function to verify mortgage calculation
  function testMortgageCalculation() {
    // Test case: $300,000 loan, 6.5% annual rate, 30 years
    const testPrincipal = 300000;
    const testAnnualRate = 0.065;
    const testMonthlyRate = testAnnualRate / 12;
    const testTotalPayments = 30 * 12;
    
    const result = calculateMonthlyPayment(testPrincipal, testMonthlyRate, testTotalPayments);
    const expected = 1896; // Approximate expected monthly payment
    
    console.log('Mortgage Calculation Test:', {
      principal: testPrincipal,
      annualRate: testAnnualRate * 100 + '%',
      monthlyRate: testMonthlyRate,
      totalPayments: testTotalPayments,
      calculated: result,
      expected: expected,
      difference: Math.abs(result - expected),
      isClose: Math.abs(result - expected) < 10
    });
    
    return Math.abs(result - expected) < 10;
  }

  function calculateMonthlyPayment(principal, monthlyRate, totalPayments) {
    // Input validation
    if (principal <= 0 || totalPayments <= 0) {
      console.error('Invalid inputs for mortgage calculation:', { principal, monthlyRate, totalPayments });
      return 0;
    }
    
    // Handle zero interest rate case
    if (monthlyRate === 0) {
      return principal / totalPayments;
    }
    
    // Standard mortgage payment formula: P = L[c(1 + c)^n]/[(1 + c)^n - 1]
    // Where: P = monthly payment, L = loan amount, c = monthly interest rate, n = total number of payments
    
    try {
      const x = Math.pow(1 + monthlyRate, totalPayments);
      const result = principal * (monthlyRate * x) / (x - 1);
      
      // Validate result
      if (isNaN(result) || !isFinite(result) || result <= 0) {
        console.error('Invalid mortgage calculation result:', { principal, monthlyRate, totalPayments, result });
        return 0;
      }
      
      // Debug logging for monthly payment calculation
      console.log('Monthly Payment Calculation Debug:', {
        principal: principal,
        monthlyRate: monthlyRate,
        totalPayments: totalPayments,
        x: x,
        result: result,
        annualRate: monthlyRate * 12 * 100
      });
      
      return result;
    } catch (error) {
      console.error('Error in mortgage calculation:', error, { principal, monthlyRate, totalPayments });
      return 0;
    }
  }

  function assessInvestmentGrade(metrics) {
    let score = 0;
    let reasons = [];

    // Cash on Cash ROI assessment (0-25 points)
    if (metrics.cashOnCashROI >= 8) {
      score += 25;
      reasons.push('Excellent cash-on-cash ROI');
    } else if (metrics.cashOnCashROI >= 6) {
      score += 20;
      reasons.push('Good cash-on-cash ROI');
    } else if (metrics.cashOnCashROI >= 4) {
      score += 15;
      reasons.push('Acceptable cash-on-cash ROI');
    } else if (metrics.cashOnCashROI >= 2) {
      score += 10;
      reasons.push('Low cash-on-cash ROI');
    } else if (metrics.cashOnCashROI >= 0) {
      score += 5;
      reasons.push('Break-even cash flow');
    } else {
      score += 0;
      reasons.push('Negative cash flow');
    }

    // Cap Rate assessment (0-25 points)
    if (metrics.capRate >= 8) {
      score += 25;
      reasons.push('Strong cap rate');
    } else if (metrics.capRate >= 6) {
      score += 20;
      reasons.push('Good cap rate');
    } else if (metrics.capRate >= 4) {
      score += 15;
      reasons.push('Average cap rate');
    } else if (metrics.capRate >= 2) {
      score += 10;
      reasons.push('Low cap rate');
    } else {
      score += 5;
      reasons.push('Very low cap rate');
    }

    // 1% Rule (0-25 points)
    if (metrics.onePercentRule >= 1.2) {
      score += 25;
      reasons.push('Exceeds 1% rule');
    } else if (metrics.onePercentRule >= 1.0) {
      score += 20;
      reasons.push('Meets 1% rule');
    } else if (metrics.onePercentRule >= 0.8) {
      score += 15;
      reasons.push('Close to 1% rule');
    } else if (metrics.onePercentRule >= 0.6) {
      score += 10;
      reasons.push('Below 1% rule');
    } else {
      score += 5;
      reasons.push('Well below 1% rule');
    }

    // Determine grade
    const normalizedScore = (score / 75) * 100;
    let grade, color;
    if (normalizedScore >= 80) {
      grade = 'A';
      color = 'success';
    } else if (normalizedScore >= 70) {
      grade = 'B';
      color = 'primary';
    } else if (normalizedScore >= 60) {
      grade = 'C';
      color = 'warning';
    } else if (normalizedScore >= 50) {
      grade = 'D';
      color = 'warning';
    } else {
      grade = 'F';
      color = 'danger';
    }

    return {
      score: normalizedScore,
      grade,
      color,
      reasons
    };
  }

  function showResults(results) {
    const resultsSection = document.getElementById('resultsSection');
    const resultsGrid = document.getElementById('resultsGrid');
    
    // Debug logging
    console.log('Calculation results:', results);
    
    let purchaseTypeText;
    if (results.purchaseType === 'cash') {
      purchaseTypeText = 'Cash Purchase';
    } else if (results.purchaseType === 'dual') {
      purchaseTypeText = 'Dual Financing';
    } else {
      purchaseTypeText = 'Loan Purchase';
    }
    
    const isCashPurchase = results.purchaseType === 'cash';
    const isDualFinancing = results.purchaseType === 'dual';
    const formatCurrency = (value) => {
      const amount = Number(value) || 0;
      const sign = amount < 0 ? '-' : '';
      return `${sign}$${Math.abs(amount).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })}`;
    };
    const formatExpense = (value) => formatCurrency(-Math.abs(Number(value) || 0));
    
    // Build results HTML based on purchase type
    let resultsHTML = `
      <div class="metric-card">
        <div class="metric-label">Purchase Type</div>
        <div class="metric-value">${purchaseTypeText}</div>
      </div>
      
      <div class="metric-card">
        <div class="metric-label">Investment Grade</div>
        <div class="metric-value grade ${results.investmentGrade.grade}">${results.investmentGrade.grade}</div>
      </div>
      
      <div class="metric-card">
        <div class="metric-label">Monthly Cash Flow</div>
        <div class="metric-value" style="color: ${results.monthlyCashFlow >= 0 ? '#28a745' : '#dc3545'}">${formatCurrency(results.monthlyCashFlow)}</div>
      </div>
      
      <div class="metric-card">
        <div class="metric-label">Annual Cash Flow</div>
        <div class="metric-value" style="color: ${results.annualCashFlow >= 0 ? '#28a745' : '#dc3545'}">${formatCurrency(results.annualCashFlow)}</div>
      </div>
      
      <div class="metric-card">
        <div class="metric-label">Cash-on-Cash ROI</div>
        <div class="metric-value" style="color: ${results.cashOnCashROI >= 0 ? '#28a745' : '#dc3545'}">${results.cashOnCashROI.toFixed(2)}%</div>
      </div>
      
      <div class="metric-card">
        <div class="metric-label">Cap Rate</div>
        <div class="metric-value">${results.capRate.toFixed(2)}%</div>
      </div>
      
      <div class="metric-card">
        <div class="metric-label">1% Rule</div>
        <div class="metric-value">${results.onePercentRule.toFixed(2)}%</div>
      </div>
      
      <div class="metric-card">
        <div class="metric-label">${isDualFinancing ? 'Cash Required' : 'Total Investment'}</div>
        <div class="metric-value">${formatCurrency(results.downPayment)}</div>
      </div>`;
    
    // Only show mortgage-related metrics for loan purchases and assumptions
    if (!isCashPurchase) {
      resultsHTML += `
        <div class="metric-card">
          <div class="metric-label">${isDualFinancing ? 'Total Monthly Payment' : 'Monthly Payment'}</div>
          <div class="metric-value">${formatCurrency(results.monthlyPayment)}</div>
        </div>`;
    }
    
    // Add monthly breakdown
    resultsHTML += `
      <div class="metric-card">
        <div class="metric-label">Monthly Breakdown</div>
        <div class="metric-value" style="font-size: 10px; text-align: left;">
          <div>Rent: ${formatCurrency(results.monthlyBreakdown.rent)}</div>`;
    
    // Show mortgage breakdown based on financing type
    if (isDualFinancing) {
      // For dual financing, we need to calculate the individual loan payments
      const existingLoanBalance = parseFloat(document.getElementById('existingLoanBalance').value) || 0;
      const existingInterestRate = parseFloat(document.getElementById('existingInterestRate').value) / 100 || 0;
      const remainingTerm = parseFloat(document.getElementById('remainingTerm').value) || 30;
      const secondLoanAmount = parseFloat(document.getElementById('secondLoanAmount').value) || 0;
      const secondInterestRate = parseFloat(document.getElementById('secondInterestRate').value) / 100 || 0;
      const secondLoanTerm = parseFloat(document.getElementById('secondLoanTerm').value) || 30;
      
      const existingMonthlyPayment = calculateMonthlyPayment(existingLoanBalance, existingInterestRate / 12, remainingTerm * 12);
      const secondMonthlyPayment = calculateMonthlyPayment(secondLoanAmount, secondInterestRate / 12, secondLoanTerm * 12);
      
      resultsHTML += `
        <div>1st Loan (${existingInterestRate * 100}%): ${formatExpense(existingMonthlyPayment)}</div>
        <div>2nd Loan (${secondInterestRate * 100}%): ${formatExpense(secondMonthlyPayment)}</div>`;
    } else if (!isCashPurchase) {
      resultsHTML += `<div>Mortgage: ${formatExpense(results.monthlyBreakdown.mortgage)}</div>`;
    }
    
    resultsHTML += `
          <div>Tax: ${formatExpense(results.monthlyBreakdown.propertyTax)}</div>
          <div>Insurance: ${formatExpense(results.monthlyBreakdown.insurance)}</div>
          <div>Mortgage Insurance: ${formatExpense(results.monthlyBreakdown.mortgageInsurance)}</div>
          <div>Maintenance: ${formatExpense(results.monthlyBreakdown.maintenance)}</div>
          <div>HOA: ${formatExpense(results.monthlyBreakdown.hoaFees)}</div>
          <div>Utilities: ${formatExpense(results.monthlyBreakdown.utilities)}</div>
          <div style="border-top: 1px solid #ddd; margin-top: 2px; padding-top: 2px; font-weight: bold;">
            Total Expenses: ${formatExpense(results.monthlyBreakdown.totalExpenses)}
          </div>
        </div>
      </div>`;
    
    resultsGrid.innerHTML = resultsHTML;
    resultsSection.style.display = 'block';
  }

  function showStatus(message, type) {
    status.innerHTML = `<div class="status ${type}">${message}</div>`;
    
    if (type === 'success' || type === 'error') {
      setTimeout(() => {
        status.innerHTML = '';
      }, 5000);
    }
  }

  function showDataPreview(data) {
    const dataPreview = document.getElementById('dataPreview');
    const calculatorSection = document.getElementById('calculatorSection');
    const updateDataBtn = document.getElementById('updateDataBtn');
    
    // Calculate total utilities
    const totalUtilities = Object.values(data.utilities || {}).reduce((sum, val) => sum + val, 0);
    const paymentBreakdown = data.monthlyPaymentBreakdown || {};
    data.originalPaymentEstimate = data.originalPaymentEstimate || {
      price: data.price,
      estimatedMonthlyPayment: paymentBreakdown.estimatedMonthlyPayment || 0,
      principalAndInterest: paymentBreakdown.principalAndInterest || 0
    };
    const formatMonthly = (value) => Math.round(value || 0).toLocaleString();
    const hasPaymentBreakdown = true;
    const utilitiesDisplay = paymentBreakdown.utilitiesNotIncluded && !paymentBreakdown.utilities
      ? 'Not included'
      : `$${formatMonthly(paymentBreakdown.utilities)}/month`;
    
    dataPreview.innerHTML = `
      <h3>📊 Extracted Data (Click to Edit):</h3>
      
      <div class="section-header">Property Details</div>
      <div class="data-row">
        <span class="data-label">Address:</span>
        <span class="data-value">${data.address}</span>
      </div>
      <div class="data-row">
        <span class="data-label">Price:</span>
        <span class="data-value">$</span>
        <input type="text" id="input-price" class="data-input" value="${data.price.toLocaleString()}" placeholder="Enter price">
      </div>
      <div class="data-row">
        <span class="data-label">Bedrooms:</span>
        <span class="data-value">${data.bedrooms}</span>
      </div>
      <div class="data-row">
        <span class="data-label">Bathrooms:</span>
        <span class="data-value">${data.bathrooms}</span>
      </div>
      <div class="data-row">
        <span class="data-label">Square Feet:</span>
        <span class="data-value">${data.squareFeet.toLocaleString()}</span>
      </div>
      <div class="data-row">
        <span class="data-label">Year Built:</span>
        <span class="data-value">${data.yearBuilt}</span>
      </div>
      
      ${hasPaymentBreakdown ? `
      <div class="section-header">Zillow Monthly Payment Estimate</div>
      <div class="data-row">
        <span class="data-label">Estimated Payment:</span>
        <span class="data-value">$</span>
        <input type="text" id="input-estimated-monthly-payment" class="data-input" value="${formatMonthly(paymentBreakdown.estimatedMonthlyPayment)}" placeholder="Estimated monthly payment">
        <span class="data-value">/month</span>
      </div>
      <div class="data-row">
        <span class="data-label">Principal & Interest:</span>
        <span class="data-value">$</span>
        <input type="text" id="input-principal-interest" class="data-input" value="${formatMonthly(paymentBreakdown.principalAndInterest)}" placeholder="Principal & interest">
        <span class="data-value">/month</span>
      </div>
      <div class="data-row">
        <span class="data-label">Mortgage Insurance:</span>
        <span class="data-value">$</span>
        <input type="text" id="input-mortgage-insurance" class="data-input" value="${formatMonthly(paymentBreakdown.mortgageInsurance || ((data.mortgageInsurance || 0) / 12))}" placeholder="Mortgage insurance">
        <span class="data-value">/month</span>
      </div>
      <div class="data-row">
        <span class="data-label">Utilities:</span>
        <span class="data-value">${utilitiesDisplay}</span>
      </div>
      ` : `
      <input type="hidden" id="input-estimated-monthly-payment" value="0">
      <input type="hidden" id="input-principal-interest" value="0">
      `}
      
      <div class="section-header">Monthly Bills & Utilities</div>
      <div class="data-row">
        <span class="data-label">Property Tax:</span>
        <span class="data-value">$</span>
        <input type="text" id="input-tax" class="data-input" value="${Math.round(data.propertyTax / 12).toLocaleString()}" placeholder="Enter monthly tax">
        <span class="data-value">/month</span>
      </div>
      <div class="data-row">
        <span class="data-label">Tax Rate (%):</span>
        <span class="data-value">$</span>
        <input type="text" id="input-tax-percentage" class="data-input" value="0" placeholder="Enter % (e.g., 1.1)" title="Enter annual tax rate as percentage. 1% = $1,890/year = $158/month for $189k property">
        <span class="data-value">% (annual)</span>
      </div>
      <div class="data-row">
        <span class="data-label">Insurance:</span>
        <span class="data-value">$</span>
        <input type="text" id="input-insurance" class="data-input" value="${Math.round(data.insurance / 12).toLocaleString()}" placeholder="Enter monthly insurance">
        <span class="data-value">/month</span>
      </div>
      ${!hasPaymentBreakdown ? `
      <div class="data-row">
        <span class="data-label">Mortgage Insurance:</span>
        <span class="data-value">$</span>
        <input type="text" id="input-mortgage-insurance" class="data-input" value="${formatMonthly((data.mortgageInsurance || 0) / 12)}" placeholder="Enter monthly mortgage insurance">
        <span class="data-value">/month</span>
      </div>
      ` : ''}
      <div class="data-row">
        <span class="data-label">HOA Fees:</span>
        <span class="data-value">$</span>
        <input type="text" id="input-hoa" class="data-input" value="${Math.round(data.hoaFees / 12).toLocaleString()}" placeholder="Enter monthly HOA">
        <span class="data-value">/month</span>
      </div>
      <div class="data-row">
        <span class="data-label">Maintenance:</span>
        <span class="data-value">$</span>
        <input type="text" id="input-maintenance" class="data-input" value="${Math.round(data.maintenance / 12).toLocaleString()}" placeholder="Enter monthly maintenance">
        <span class="data-value">/month</span>
      </div>
      <div class="data-row">
        <span class="data-label">Electricity:</span>
        <span class="data-value">$</span>
        <input type="text" id="input-electricity" class="data-input" value="${data.utilities?.electricity || 0}" placeholder="Enter monthly electricity">
        <span class="data-value">/month</span>
      </div>
      <div class="data-row">
        <span class="data-label">Water:</span>
        <span class="data-value">$</span>
        <input type="text" id="input-water" class="data-input" value="${data.utilities?.water || 0}" placeholder="Enter monthly water">
        <span class="data-value">/month</span>
      </div>
      <div class="data-row">
        <span class="data-label">Gas:</span>
        <span class="data-value">$</span>
        <input type="text" id="input-gas" class="data-input" value="${data.utilities?.gas || 0}" placeholder="Enter monthly gas">
        <span class="data-value">/month</span>
      </div>
      <div class="data-row">
        <span class="data-label">Internet:</span>
        <span class="data-value">$</span>
        <input type="text" id="input-internet" class="data-input" value="${data.utilities?.internet || 0}" placeholder="Enter monthly internet">
        <span class="data-value">/month</span>
      </div>
      <div class="data-row">
        <span class="data-label">Trash:</span>
        <span class="data-value">$</span>
        <input type="text" id="input-trash" class="data-input" value="${data.utilities?.trash || 0}" placeholder="Enter monthly trash">
        <span class="data-value">/month</span>
      </div>
      <div class="data-row">
        <span class="data-label">Other Utilities:</span>
        <span class="data-value">$</span>
        <input type="text" id="input-utilities-other" class="data-input" value="${data.utilities?.other || 0}" placeholder="Enter other monthly utilities">
        <span class="data-value">/month</span>
      </div>
      
      <div class="section-header">Rental Income</div>
      <div class="data-row">
        <span class="data-label">Rental Income:</span>
        <span class="data-value">$</span>
        <input type="text" id="input-rent" class="data-input" value="${data.estimatedRent.toLocaleString()}" placeholder="Enter monthly rent">
        <span class="data-value">/month</span>
      </div>
    `;
    
    dataPreview.style.display = 'block';
    calculatorSection.style.display = 'block';
    updateDataBtn.style.display = 'block';
    calculateClosingCosts();
    updateEstimatedPaymentPreview();
    
    // Setup purchase type toggle after calculator section is shown
    setTimeout(setupPurchaseTypeToggle, 100);
  }

  // Fallback extraction function
  async function extractDataDirectly(tabId) {
    try {
      const results = await chrome.scripting.executeScript({
        target: { tabId: tabId },
        function: () => {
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
                break;
              }
            }
          }

          // Extract address
          const addressSelectors = [
            '[data-testid="address"]',
            '.address',
            'h1[data-testid="address"]',
            '.ds-address',
            '.home-summary-row .summary-key'
          ];
          
          for (const selector of addressSelectors) {
            const element = document.querySelector(selector);
            if (element) {
              data.address = element.textContent.trim();
              break;
            }
          }

          // Extract property details from various sections
          const allText = document.body.textContent.toLowerCase();
          const normalizedText = document.body.textContent.replace(/\s+/g, ' ').trim();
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
          
          // Extract bedrooms
          const bedMatch = allText.match(/(\d+)\s*bed/);
          if (bedMatch) data.bedrooms = parseInt(bedMatch[1]);
          
          // Extract bathrooms
          const bathMatch = allText.match(/(\d+(?:\.\d+)?)\s*bath/);
          if (bathMatch) data.bathrooms = parseFloat(bathMatch[1]);
          
          // Extract square feet
          const sqftMatch = allText.match(/(\d{1,3}(?:,\d{3})*)\s*sq\s*ft/);
          if (sqftMatch) data.squareFeet = parseInt(sqftMatch[1].replace(/,/g, ''));
          
          // Extract year built
          const yearMatch = allText.match(/(19|20)\d{2}/);
          if (yearMatch) data.yearBuilt = parseInt(yearMatch[0]);

          // Extract Zillow's monthly payment breakdown when present.
          const estimatedMonthlyPayment = parseMonthlyAmountAfterLabel('Estimated\\s+monthly\\s+payment');
          const principalAndInterest = parseMonthlyAmountAfterLabel('Principal\\s*(?:&|and)\\s*interest');
          const mortgageInsurance = parseMonthlyAmountAfterLabel('Mortgage\\s+insurance');
          const monthlyPropertyTaxes = parseMonthlyAmountAfterLabel('Property\\s+taxes?');
          const monthlyHomeInsurance = parseMonthlyAmountAfterLabel('Home\\s+insurance');
          const monthlyHoaFeeBreakdown = parseAmountWithFrequencyAfterLabel('HOA\\s+fees?') || parseHoaFee();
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
          if (data.estimatedRent === 0) data.estimatedRent = Math.round(data.price * 0.01);
          
          // Calculate other expenses only when Zillow did not provide them.
          if (data.propertyTax === 0) data.propertyTax = Math.round(data.price * 0.012);
          if (data.insurance === 0) data.insurance = Math.round(data.price * 0.0035);
          data.maintenance = Math.round(data.price * 0.015);
          
          // Set default utilities
          data.utilities.electricity = 150;
          data.utilities.water = 50;
          data.utilities.gas = 80;
          data.utilities.internet = 70;
          data.utilities.trash = 30;
          
          return data;
        }
      });
      
      return results[0].result;
    } catch (error) {
      console.error('Fallback extraction failed:', error);
      return null;
    }
  }

  // Check if we're on a Zillow page on popup open
  chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
    const tab = tabs[0];
    if (!tab.url.includes('zillow.com')) {
      showStatus('Please navigate to a Zillow property page to use this extension', 'error');
      extractBtn.disabled = true;
    }
  });


}); 