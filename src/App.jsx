import React, { useState, useEffect, useRef } from 'react';
import { CreditCard, Banknote, Receipt, ArrowLeft, ArrowRight, Activity, Database } from 'lucide-react';

/**
 * ATM CASE STUDY - SIMULATION
 * Re-implemented with standard CSS (No Tailwind/Bootstrap)
 * Localized for Indian Banking System (INR/₹)
 */

// --- MOCK DATABASE ---
const INITIAL_ACCOUNTS = [
  { accountNumber: "12345", pin: "5555", balance: 50000.0, name: "Ayush Gupta" },
  { accountNumber: "67890", pin: "1234", balance: 15000.0, name: "Ashutosh Gupta" }
];

export default function App() {
  // --- STATE MANAGEMENT ---
  const [screenText, setScreenText] = useState(["Namaste", "Please enter Account Number"]);
  const [inputBuffer, setInputBuffer] = useState("");
  const [isPinMode, setIsPinMode] = useState(false);
  const [cashSlotOpen, setCashSlotOpen] = useState(false);
  const [depositSlotOpen, setDepositSlotOpen] = useState(false);
  const [isReceiptPrinting, setIsReceiptPrinting] = useState(false);
  
  const [step, setStep] = useState("AUTH_ACCOUNT");
  const [currentAccount, setCurrentAccount] = useState(null);
  const [accounts, setAccounts] = useState(INITIAL_ACCOUNTS);
  
  const [systemLogs, setSystemLogs] = useState([]);
  const logsEndRef = useRef(null);

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [systemLogs]);

  const logEvent = (component, action, details = "") => {
    const timestamp = new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second:'2-digit' });
    setSystemLogs(prev => [...prev, { id: Date.now(), time: timestamp, component, action, details }]);
  };

  // --- LOGIC ---
  const handleKeypadClick = (key) => {
    if (key === 'Enter') processEnter();
    else if (key === 'Clear') { setInputBuffer(""); logEvent("Keypad", "Cleared Input"); }
    else if (key === 'Cancel') { resetSession(); logEvent("Keypad", "Cancelled Session"); }
    else if (inputBuffer.length < 8) setInputBuffer(prev => prev + key);
  };

  const processEnter = () => {
    logEvent("Keypad", "Pressed Enter", `Input: ${isPinMode ? "****" : inputBuffer}`);
    switch (step) {
      case "AUTH_ACCOUNT": validateAccount(inputBuffer); break;
      case "AUTH_PIN": validatePin(inputBuffer); break;
      case "DEPOSIT_AMOUNT": processDeposit(inputBuffer); break;
      default: break;
    }
  };

  const resetSession = () => {
    setStep("AUTH_ACCOUNT");
    setCurrentAccount(null);
    setInputBuffer("");
    setIsPinMode(false);
    setScreenText(["Namaste", "Please enter Account Number"]);
    setCashSlotOpen(false);
    setDepositSlotOpen(false);
    setIsReceiptPrinting(false);
    logEvent("ATM", "Session Reset");
  };

  const validateAccount = (accNum) => {
    logEvent("BankDatabase", "Querying Account", `ID: ${accNum}`);
    setTimeout(() => {
      const account = accounts.find(a => a.accountNumber === accNum);
      if (account) {
        setCurrentAccount(account);
        setStep("AUTH_PIN");
        setIsPinMode(true);
        setInputBuffer("");
        setScreenText([`Hello, ${account.name}`, "Please enter PIN:"]);
        logEvent("ATM", "Account Found", "Requesting PIN");
      } else {
        setScreenText(["Invalid Account Number", "Please try again"]);
        setInputBuffer("");
        logEvent("BankDatabase", "Error", "Account not found");
      }
    }, 500);
  };

  const validatePin = (pin) => {
    logEvent("BankDatabase", "Verifying PIN", "****");
    setTimeout(() => {
      if (currentAccount && currentAccount.pin === pin) {
        setStep("MAIN_MENU");
        setIsPinMode(false);
        setInputBuffer("");
        setScreenText([]); // Cleared "Select Transaction"
        logEvent("ATM", "Authenticated", "Access Granted");
      } else {
        setScreenText(["Invalid PIN", "Please try again"]);
        setInputBuffer("");
        logEvent("BankDatabase", "Auth Failed", "Invalid PIN");
      }
    }, 500);
  };

  const executeWithdrawal = (amount) => {
    logEvent("Transaction", "Initiating Withdrawal", `₹${amount}`);
    if (currentAccount.balance >= amount) {
      const updatedAccounts = accounts.map(acc => {
        if (acc.accountNumber === currentAccount.accountNumber) {
          return { ...acc, balance: acc.balance - amount };
        }
        return acc;
      });
      setAccounts(updatedAccounts);
      setCurrentAccount(prev => ({ ...prev, balance: prev.balance - amount }));
      
      setScreenText(["Please take your cash", "and your receipt."]);
      setCashSlotOpen(true);
      setIsReceiptPrinting(true);
      logEvent("CashDispenser", "Dispensing", `₹${amount}`);
      logEvent("BankDatabase", "Update Balance", `New Bal: ₹${currentAccount.balance - amount}`);
      
      setTimeout(() => {
        setCashSlotOpen(false);
        setIsReceiptPrinting(false);
        resetSession();
      }, 4000);
    } else {
      setScreenText(["Insufficient Funds", `Balance: ₹${currentAccount.balance}`]);
      logEvent("BankDatabase", "Transaction Declined", "Insufficient Funds");
      setTimeout(() => {
        setStep("MAIN_MENU");
        setScreenText([]); // Cleared "Select Transaction"
      }, 2000);
    }
  };

  const initiateDeposit = () => {
    setStep("DEPOSIT_AMOUNT");
    setScreenText(["Enter deposit amount", "in Rupees (₹)"]);
    setInputBuffer("");
  };

  const processDeposit = (amountStr) => {
    // In India, we typically treat input as whole rupees
    const amount = parseFloat(amountStr);
    
    if (isNaN(amount) || amount <= 0) {
      setScreenText(["Invalid Amount", "Try again"]);
      return;
    }

    setDepositSlotOpen(true);
    setScreenText(["Please insert notes", "into the deposit slot."]);
    logEvent("DepositSlot", "Waiting for cash", `₹${amount}`);

    setTimeout(() => {
      setDepositSlotOpen(false);
      const updatedAccounts = accounts.map(acc => {
        if (acc.accountNumber === currentAccount.accountNumber) {
          return { ...acc, balance: acc.balance + amount };
        }
        return acc;
      });
      setAccounts(updatedAccounts);
      setCurrentAccount(prev => ({ ...prev, balance: prev.balance + amount }));
      setScreenText(["Deposit Successful", `New Balance: ₹${(currentAccount.balance + amount).toFixed(2)}`]);
      logEvent("BankDatabase", "Funds Credited", `+₹${amount}`);
      setTimeout(() => resetSession(), 3000);
    }, 2500);
  };

  const checkBalance = () => {
    logEvent("Transaction", "Balance Inquiry");
    setStep("BALANCE_INQUIRY");
    setScreenText([`Account: ${currentAccount.accountNumber}`, `Balance: ₹${currentAccount.balance.toFixed(2)}`]);
  };

  // --- SUB-COMPONENTS ---

  const Screen = () => {
    const getLeftLabels = () => {
      if (step === "MAIN_MENU") return ["Check Balance", "Withdraw", "Deposit"];
      if (step === "WITHDRAW_MENU") return ["₹20", "₹50", "₹100"]; // Indian Denominations
      return ["", "", ""];
    };

    const getRightLabels = () => {
      if (step === "MAIN_MENU") return ["", "", "Exit Card"];
      if (step === "WITHDRAW_MENU") return ["₹200", "₹500", "Cancel"]; // Indian Denominations + Cancel
      if (step === "BALANCE_INQUIRY") return ["", "", "Back"];
      return ["", "", ""];
    };

    const leftLabels = getLeftLabels();
    const rightLabels = getRightLabels();
    const isMenuMode = ["MAIN_MENU", "WITHDRAW_MENU", "BALANCE_INQUIRY"].includes(step);

    return (
      <div className="screen-bezel">
        <div className="crt-effect"></div>
        <div className="screen-content">
          {step === "MAIN_MENU" && (
            <div className="screen-header">
               <span>Main Menu</span>
            </div>
          )}
          {step === "WITHDRAW_MENU" && (
            <div className="screen-header">
               <span>Select Amount</span>
            </div>
          )}

          <div className="screen-center-text">
            {screenText.map((line, i) => (
              <div key={i} className={`screen-line ${isMenuMode ? 'small-text' : 'large-text'}`}>
                {line}
              </div>
            ))}
            {(["AUTH_ACCOUNT", "AUTH_PIN", "DEPOSIT_AMOUNT"].includes(step)) && (
              <div className="input-echo">
                {isPinMode ? "*".repeat(inputBuffer.length) : inputBuffer}
              </div>
            )}
          </div>

          {isMenuMode && (
             <div className="menu-overlay">
               <div className="menu-column left">
                 {leftLabels.map((lbl, i) => (
                   <span key={i} className="menu-label">
                     {lbl && <span className="arrow">➤</span>} {lbl}
                   </span>
                 ))}
               </div>
               <div className="menu-column right">
                 {rightLabels.map((lbl, i) => (
                    <span key={i} className="menu-label">
                      {lbl} {lbl && <span className="arrow">◀</span>}
                    </span>
                 ))}
               </div>
             </div>
          )}
        </div>
      </div>
    );
  };

  const SideButtons = ({ side }) => {
    const isLeft = side === 'left';
    
    const handleSideClick = (index) => {
      if (!["MAIN_MENU", "WITHDRAW_MENU", "BALANCE_INQUIRY"].includes(step)) return;
      logEvent("ATM", "Side Button Pressed", `${side}-${index}`);

      if (step === "MAIN_MENU") {
        if (isLeft && index === 0) checkBalance();
        if (isLeft && index === 1) setStep("WITHDRAW_MENU");
        if (isLeft && index === 2) initiateDeposit();
        if (!isLeft && index === 2) resetSession();
      } else if (step === "WITHDRAW_MENU") {
        // Indian Denominations mapping
        if (isLeft && index === 0) executeWithdrawal(20);
        if (isLeft && index === 1) executeWithdrawal(50);
        if (isLeft && index === 2) executeWithdrawal(100);
        if (!isLeft && index === 0) executeWithdrawal(200);
        if (!isLeft && index === 1) executeWithdrawal(500);
        if (!isLeft && index === 2) { setStep("MAIN_MENU"); setScreenText([]); } // Cancel
      } else if (step === "BALANCE_INQUIRY") {
        if (!isLeft && index === 2) { 
          setStep("MAIN_MENU");
          setScreenText([]); // Cleared "Select Transaction"
        }
      }
    };

    return (
      <div className="side-buttons-container">
        {[0, 1, 2].map(i => (
          <button key={i} onClick={() => handleSideClick(i)} className="hardware-button">
            {isLeft ? <ArrowRight size={16} /> : <ArrowLeft size={16} />}
          </button>
        ))}
      </div>
    );
  };

  const KeypadKey = ({ val, action, color }) => {
    let className = "keypad-key";
    if (color === 'red') className += " key-red";
    else if (color === 'yellow') className += " key-yellow";
    else if (color === 'green') className += " key-green";

    return (
      <button onClick={() => handleKeypadClick(val)} className={className}>
        {val}
      </button>
    );
  };

  return (
    <div className="app-container">
      <style>{`
        /* Reset & Basics */
        * { box-sizing: border-box; }
        .app-container {
          min-height: 100vh;
          width: 100vw;
          background-color: #f1f5f9;
          padding: 2rem;
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          display: flex;
          flex-direction: column;
          gap: 2rem;
          align-items: center; /* Centered Vertically */
          justify-content: center; /* Centered Horizontally */
        }

        /* Responsive Layout */
        @media (min-width: 768px) {
          .app-container {
            flex-direction: row;
          }
        }

        /* ATM Machine Body */
        .atm-body {
          width: 100%;
          max-width: 500px;
          background-color: #1f2937;
          border-radius: 1.5rem;
          padding: 1.5rem;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
          border-top: 8px solid #374151;
          color: white;
          position: relative;
        }

        .atm-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1.5rem;
          padding: 0 0.5rem;
        }
        
        .brand { display: flex; align-items: center; gap: 0.5rem; color: #d1d5db; font-weight: bold; }
        .brand-icon { color: #60a5fa; }
        .terminal-id { font-size: 0.75rem; color: #6b7280; }

        /* Screen Area Wrapper */
        .screen-wrapper {
          display: flex;
          background-color: #374151;
          border-radius: 0.75rem;
          padding: 0.5rem;
          margin-bottom: 2rem;
          border: 1px solid #4b5563;
          box-shadow: inset 0 2px 4px 0 rgba(0, 0, 0, 0.2);
        }

        .screen-wrapper-inner {
          flex: 1;
          position: relative;
        }

        /* The Screen Display (Green Part) */
        .screen-bezel {
          background-color: #064e3b; /* green-900 */
          border: 4px solid #4b5563;
          border-radius: 0.5rem;
          height: 12rem;
          position: relative;
          overflow: hidden;
          box-shadow: inset 0 2px 4px 0 rgba(0, 0, 0, 0.3);
        }

        .crt-effect {
          position: absolute;
          inset: 0;
          background-image: linear-gradient(0deg, transparent 24%, rgba(32, 255, 77, .1) 25%, rgba(32, 255, 77, .1) 26%, transparent 27%, transparent 74%, rgba(32, 255, 77, .1) 75%, rgba(32, 255, 77, .1) 76%, transparent 77%, transparent), linear-gradient(90deg, transparent 24%, rgba(32, 255, 77, .1) 25%, rgba(32, 255, 77, .1) 26%, transparent 27%, transparent 74%, rgba(32, 255, 77, .1) 75%, rgba(32, 255, 77, .1) 76%, transparent 77%, transparent);
          background-size: 30px 30px;
          opacity: 0.2;
          pointer-events: none;
          z-index: 1;
        }

        .screen-content {
          position: relative;
          z-index: 10;
          width: 100%;
          height: 100%;
          padding: 0.5rem;
          font-family: 'Courier New', Courier, monospace;
          color: #4ade80; /* green-400 */
        }

        .screen-header {
          position: absolute;
          top: 0.5rem;
          left: 0;
          right: 0;
          text-align: center;
          border-bottom: 1px solid rgba(22, 101, 52, 0.5);
          padding-bottom: 0.25rem;
        }
        .screen-header span {
          font-size: 0.875rem;
          font-weight: bold;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: #86efac;
        }

        .screen-center-text {
          position: absolute;
          inset: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          pointer-events: none;
        }

        .screen-line { text-align: center; margin-bottom: 0.25rem; }
        .large-text { font-size: 1.25rem; font-weight: bold; }
        .small-text { font-size: 0.75rem; opacity: 0.8; }

        .input-echo {
          margin-top: 1rem;
          border-bottom: 2px solid #4ade80;
          min-width: 100px;
          text-align: center;
          font-size: 1.25rem;
          animation: blink 1s infinite;
        }

        /* Menu Overlay */
        .menu-overlay {
          position: absolute;
          inset: 0;
          display: flex;
          justify-content: space-between;
          padding: 2rem 0.75rem;
        }
        
        .menu-column { display: flex; flex-direction: column; justify-content: space-between; height: 100%; }
        .menu-column.left { align-items: flex-start; }
        .menu-column.right { align-items: flex-end; }

        .menu-label {
          background-color: rgba(6, 78, 59, 0.8);
          padding: 0 0.25rem;
          font-weight: bold;
          font-size: 0.875rem;
          letter-spacing: 0.05em;
          display: flex;
          align-items: center;
          box-shadow: 0 1px 2px rgba(0,0,0,0.2);
        }
        .arrow { font-size: 0.6rem; margin: 0 0.25rem; }

        /* Hardware Buttons (Side) */
        .side-buttons-container {
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          padding: 2rem 0.5rem;
          height: 12rem;
        }

        .hardware-button {
          width: 3rem;
          height: 2rem;
          background-color: #d1d5db;
          border: none;
          border-bottom: 4px solid #9ca3af;
          border-radius: 0.25rem;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #4b5563;
          transition: all 0.1s;
        }
        .hardware-button:active {
          border-bottom-width: 0;
          transform: translateY(2px);
        }
        .hardware-button:hover { background-color: #e5e7eb; color: black; }

        /* Hardware Slots (Cash, Receipt, Deposit) */
        .slots-area {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 2rem;
          padding: 0 1rem;
        }

        .slot-group { display: flex; flex-direction: column; align-items: center; position: relative; }
        .slot-label { color: #9ca3af; font-size: 0.75rem; font-weight: bold; text-transform: uppercase; margin-top: 0.5rem; }

        .receipt-slot {
          width: 6rem;
          height: 0.75rem;
          background-color: black;
          border-radius: 9999px;
          margin-bottom: 0.25rem;
          position: relative;
        }
        .receipt-paper {
          position: absolute;
          top: 0;
          left: 0.5rem;
          width: 5rem;
          height: 6rem;
          background-color: white;
          box-shadow: 0 1px 2px rgba(0,0,0,0.1);
          z-index: 0; /* Behind slot */
          padding: 0.25rem;
          display: flex;
          flex-direction: column;
          align-items: center;
          font-family: monospace;
          font-size: 6px;
          border-top: 1px solid #e5e7eb;
          animation: pulse 1s ease-in-out infinite;
        }

        .cash-slot-housing {
          width: 12rem;
          height: 3rem;
          background-color: #111827;
          border-radius: 0.5rem;
          border-bottom: 4px solid #030712;
          position: relative;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: box-shadow 0.3s;
        }
        .cash-slot-open { box-shadow: 0 0 15px rgba(50, 255, 50, 0.5); }
        .cash-icon { color: #22c55e; animation: bounce 1s infinite; }

        .deposit-slot {
          width: 6rem;
          height: 0.75rem;
          background-color: #111827;
          border-radius: 9999px;
          margin-bottom: 0.25rem;
          position: relative;
          transition: all 0.3s;
        }
        .deposit-slot-active { 
          box-shadow: 0 0 10px rgba(255, 255, 50, 0.5); 
          background-color: #1f2937; 
        }
        .deposit-icon {
          position: absolute;
          top: -1rem;
          left: 2rem;
          color: #eab308;
          animation: bounce 1s infinite;
          transform: rotate(90deg);
        }

        /* Keypad */
        .keypad-container {
          background-color: #e5e7eb;
          padding: 1.5rem;
          border-radius: 1rem 1rem 0.75rem 0.75rem;
          box-shadow: inset 0 2px 4px 0 rgba(0, 0, 0, 0.1);
          border: 1px solid #9ca3af;
        }
        .keypad-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 1rem;
        }

        .keypad-key {
          height: 3rem;
          background-color: #e5e7eb;
          border: 1px solid #d1d5db;
          border-bottom: 4px solid #9ca3af;
          border-radius: 0.25rem;
          font-weight: bold;
          font-size: 1.125rem;
          color: #1f2937;
          cursor: pointer;
          transition: all 0.1s;
        }
        .keypad-key:hover { background-color: white; }
        .keypad-key:active { border-bottom-width: 0; transform: translateY(2px); }

        .key-red { background-color: #ef4444; border-color: #b91c1c; color: white; }
        .key-red:hover { background-color: #f87171; }
        
        .key-yellow { background-color: #facc15; border-color: #ca8a04; color: black; }
        .key-yellow:hover { background-color: #fde047; }
        
        .key-green { background-color: #16a34a; border-color: #166534; color: white; }
        .key-green:hover { background-color: #22c55e; }

        /* Log Panel */
        .log-panel {
          width: 100%;
          max-width: 20rem;
          height: 600px;
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .help-card {
          background-color: white;
          padding: 1rem;
          border-radius: 0.75rem;
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
          border: 1px solid #dbeafe;
        }
        .help-title { display: flex; align-items: center; gap: 0.5rem; color: #1e3a8a; font-weight: bold; font-size: 1.125rem; margin-bottom: 0.5rem; }
        .help-text { font-size: 0.875rem; color: #4b5563; }
        .help-creds { background-color: #eff6ff; padding: 0.5rem; border-radius: 0.25rem; color: #1e40af; font-family: monospace; font-size: 0.75rem; margin-top: 0.5rem; }

        .log-container {
          background-color: black;
          border-radius: 0.75rem;
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
          flex: 1;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          font-family: monospace;
          font-size: 0.75rem;
          border: 1px solid #374151;
        }
        .log-header {
          background-color: #111827;
          padding: 0.75rem;
          border-bottom: 1px solid #1f2937;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .log-title { color: #d1d5db; font-weight: bold; display: flex; align-items: center; gap: 0.5rem; }
        .log-led { height: 0.5rem; width: 0.5rem; background-color: #22c55e; border-radius: 50%; box-shadow: 0 0 5px #22c55e; }

        .log-body {
          padding: 1rem;
          overflow-y: auto;
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
          color: #22c55e;
        }
        .log-entry { border-left: 2px solid #374151; padding-left: 0.5rem; }
        .log-meta { display: flex; justify-content: space-between; color: #6b7280; font-size: 0.65rem; margin-bottom: 0.1rem; }
        .log-comp { color: #c084fc; font-weight: bold; }
        .log-action { color: #93c5fd; margin-right: 0.5rem; }
        .log-detail { color: white; }

        /* Animations */
        @keyframes blink { 50% { opacity: 0; } }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
        @keyframes bounce { 
          0%, 100% { transform: translateY(-10%); animation-timing-function: cubic-bezier(0.8,0,1,1); }
          50% { transform: translateY(0); animation-timing-function: cubic-bezier(0,0,0.2,1); }
        }
      `}</style>

      {/* --- ATM MACHINE UI --- */}
      <div className="atm-body">
        <div className="atm-header">
          <div className="brand">
            <Activity className="brand-icon" />
            <span>BankOS v2.4</span>
          </div>
          <div className="terminal-id">TERMINAL #4492</div>
        </div>

        {/* Screen Area */}
        <div className="screen-wrapper">
          <SideButtons side="left" />
          <div className="screen-wrapper-inner">
             <Screen />
          </div>
          <SideButtons side="right" />
        </div>

        {/* Hardware Slots Area */}
        <div className="slots-area">
            
            {/* Receipt Printer */}
            <div className="slot-group">
              <div className="receipt-slot">
                {isReceiptPrinting && (
                   <div className="receipt-paper">
                      <span style={{fontWeight: 'bold', marginBottom: '2px'}}>BANK RECEIPT</span>
                      <span>{new Date().toLocaleDateString()}</span>
                      <span>----------------</span>
                      <span style={{margin: '2px 0'}}>TRANSACTION COMPLETE</span>
                      <span>----------------</span>
                      <span>DHANYAVAD</span>
                   </div>
                )}
              </div>
              <span className="slot-label">Receipt</span>
            </div>

            {/* Cash Dispenser */}
            <div className="slot-group">
              <div className={`cash-slot-housing ${cashSlotOpen ? 'cash-slot-open' : ''}`}>
                 {cashSlotOpen && (
                   <div className="cash-icon">
                      <Banknote size={32} />
                   </div>
                 )}
                 <div style={{position: 'absolute', bottom: 0, left: 0, right: 0, height: '4px', background: 'black', opacity: 0.5}}></div>
              </div>
              <span className="slot-label">Cash Dispenser</span>
            </div>

            {/* Deposit Slot */}
            <div className="slot-group">
              <div className={`deposit-slot ${depositSlotOpen ? 'deposit-slot-active' : ''}`}>
                 {depositSlotOpen && (
                   <div className="deposit-icon">
                     <ArrowRight size={20}/>
                   </div>
                 )}
              </div>
              <span className="slot-label">Deposit</span>
            </div>
        </div>

        {/* Keypad Area */}
        <div className="keypad-container">
          <div className="keypad-grid">
             <KeypadKey val="1" />
             <KeypadKey val="2" />
             <KeypadKey val="3" />
             <KeypadKey val="Cancel" action color="red" />
             
             <KeypadKey val="4" />
             <KeypadKey val="5" />
             <KeypadKey val="6" />
             <KeypadKey val="Clear" action color="yellow" />
             
             <KeypadKey val="7" />
             <KeypadKey val="8" />
             <KeypadKey val="9" />
             <KeypadKey val="Enter" action color="green" />
             
             <div></div> {/* Spacer */}
             <KeypadKey val="0" />
             <div></div> {/* Spacer */}
          </div>
        </div>
      </div>

      {/* --- EDUCATIONAL LOG PANEL --- */}
      <div className="log-panel">
        {/* Help Card */}
        <div className="help-card">
          <h3 className="help-title">
            <CreditCard size={20}/> ATM User Guide
          </h3>
          <div className="help-text">
            <p>Use the simulator to explore ATM states.</p>
            <div className="help-creds">
              <strong>Account:</strong> 12345<br/>
              <strong>PIN:</strong> 5555
            </div>
             <div className="help-creds">
              <strong>Account:</strong> 67890<br/>
              <strong>PIN:</strong> 1234
            </div>
          </div>
        </div>

        {/* System Log */}
        <div className="log-container">
          <div className="log-header">
            <span className="log-title">
              <Database size={14} color="#c084fc"/> System Internals
            </span>
            <span className="log-led"></span>
          </div>
          <div className="log-body">
             {systemLogs.length === 0 && <span style={{color: '#4b5563', fontStyle: 'italic'}}>System ready. Waiting for input...</span>}
             {systemLogs.map((log) => (
               <div key={log.id} className="log-entry">
                 <div className="log-meta">
                   <span>[{log.time}]</span>
                   <span className="log-comp">{log.component}</span>
                 </div>
                 <div>
                   <span className="log-action">{log.action}</span>
                   <span className="log-detail">{log.details}</span>
                 </div>
               </div>
             ))}
             <div ref={logsEndRef} />
          </div>
        </div>
      </div>

    </div>
  );
}