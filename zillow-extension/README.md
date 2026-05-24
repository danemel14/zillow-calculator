#  Zillow Calculator Extension

this is legit what i am using to analyze potential real estate investments from Zillow listings.

## What It Does

- **Gets property info** from Zillow (price, bedrooms, bathrooms, etc.)
- **Calculates if it's a good investment** 
- **Shows monthly cash flow** (how much money you'll make/lose)
- **Lets you edit numbers** to see different scenarios
- **Exports results** to a spreadsheet

## How to Install

1. **Download** this folder to your computer
2. **Open Chrome** and go to `chrome://extensions/`
3. **Turn on "Developer mode"** (switch in top right)
4. **Click "Load unpacked"** and pick the `zillow-extension` folder
5. **Done!** The extension icon will appear in your toolbar

## How to Use

### Step 1: Get Property Data
- **Go to any Zillow listing**
- **Click the extension icon**
- **Click "Extract Property Data"**

### Step 2: Edit the Numbers
- **Change any numbers** you want (rent, taxes, utilities, etc.)
- **Enter your loan details** (down payment, interest rate)

### Step 3: See Results
- **Click "Update Data & Calculate"**
- **Check the investment grade** (A = great, F = bad)
- **See your monthly cash flow**

### Step 4: Save Results
- **Click "Export to CSV"** to download a spreadsheet
- **Save it** for later or share with others

## What the Numbers Mean

### **Cash Flow**
- **Monthly Cash Flow**: How much money you make/lose each month
- **Annual Cash Flow**: Yearly profit/loss

### **Investment Grade**
- **A**: Great investment
- **B**: Good investment  
- **C**: Okay investment
- **D**: Bad investment
- **F**: Avoid this

### **Other Important Numbers**
- **Cap Rate**: How good the investment is (higher = better)
- **1% Rule**: Rent should be at least 1% of the house price
- **ROI**: How much money you make on your investment

## Troubleshooting

**Extension not working?**
- Make sure you're on a Zillow property page
- Try refreshing the page
- Check that Developer mode is on

**Numbers look wrong?**
- Make sure you entered realistic amounts
- Check that you didn't include dollar signs in the input boxes

## Files in This Extension

- `manifest.json` - Tells Chrome this is an extension
- `popup.html` - The popup window you see
- `popup.js` - Makes the buttons work
- `content.js` - Gets data from Zillow

---

**That's it! Happy house hunting gang! ** 