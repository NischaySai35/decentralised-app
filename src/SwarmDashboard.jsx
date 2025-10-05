import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Leaf, Wallet, Users, Settings, Zap, CheckCircle, XCircle, Loader2, RefreshCw } from 'lucide-react';

// === FIREBASE IMPORTS AND CONFIG (MANDATORY SETUP) ===
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, onSnapshot, collection, runTransaction, setLogLevel } from 'firebase/firestore';

// Global variables provided by the environment
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyA7ZNM0SSxLC1cHeSebnKyhi6oZelRM75Q",
  authDomain: "paranoxswarm.firebaseapp.com",
  projectId: "paranoxswarm",
  storageBucket: "paranoxswarm.firebasestorage.app",
  messagingSenderId: "823228021659",
  appId: "1:823228021659:web:a8f70afeb88f64007f3f3e",
  measurementId: "G-LPT5DK6SD3"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : null;

// Initialize Firebase services outside of the component to avoid re-initialization
let db, auth;
if (firebaseConfig) {
    db = getFirestore(app);
    auth = getAuth(app);
    setLogLevel('debug'); // FIX: Added Firebase Debug Logging
} else {
    console.error("Firebase configuration not found. Running in offline mock mode.");
}
// ====================================================


// === Visual / Theming: background & header icon (replace with your actual paths) ===
const bgImagePath = '/bg.jpg'; // e.g. '/assets/bg-farm.jpg'
const headerIconPath = '/icon.jpg';   // e.g. '/assets/logo-round.png'
// ====================================================

// === Utility Components ===

// Card: slightly more translucent so background image shows through (80%)
const Card = ({ children, title, className = '' }) => (
  <div className={`bg-white/80 backdrop-blur-sm p-6 rounded-xl shadow-2xl border border-gray-100 ${className}`}>
    {title && <h2 className="text-xl font-semibold mb-4 text-gray-800 border-b pb-2">{title}</h2>}
    {children}
  </div>
);

// Added missing IconText helper to avoid "IconText is not defined" runtime error
const IconText = ({ icon: Icon, children, className = '' }) => (
  <div className={`flex items-center space-x-2 ${className}`}>
    {Icon && <Icon className="w-5 h-5" />}
    <div>{children}</div>
  </div>
);

// Custom Modal component to replace alert()
const TransactionModal = ({ isOpen, onClose, title, message, isSuccess }) => {
    if (!isOpen) return null;
    
    return (
        <div className="fixed inset-0 bg-gray-900 bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-xl shadow-2xl max-w-sm w-full transform transition-all duration-300 scale-100">
                <div className="flex flex-col items-center">
                    {isSuccess ? 
                        <CheckCircle className="w-12 h-12 text-green-500 mb-4" /> : 
                        <XCircle className="w-12 h-12 text-red-500 mb-4" />
                    }
                    <h3 className="text-xl font-bold mb-2 text-gray-800 whitespace-pre-line">{title}</h3>
                    <p className="text-gray-600 text-center text-sm mb-4 whitespace-pre-line">{message}</p>
                    <button 
                        onClick={onClose} 
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 rounded-lg transition duration-200"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

// === Firestore Paths and Initial Data ===

const initialWalletState = {
    address: '0xAgriFarmMock', // Will be replaced by Firebase User ID
    tokens: 0.00,
    contributionScore: 0,
    verifiedImages: 0,
};

const DAO_PROPOSAL_ID = 'PRO-20250915-001';
const initialProposal = {
    id: DAO_PROPOSAL_ID,
    title: 'Proposal: Increase Outbreak Prediction Threshold (Beta Model v2.1)',
    description: 'To reduce false positives during monsoon season, adjust the confidence threshold for "Outbreak Warning" from 85% to 92%.',
    votesYes: 450,
    votesNo: 150,
    status: 'Active',
    voters: {}, // Stores which users have voted
};

// Function to get Firestore document paths
const getWalletDocRef = (userId) => doc(db, 'artifacts', appId, 'users', userId, 'wallet', 'main');
const getDaoProposalDocRef = () => doc(db, 'artifacts', appId, 'public', 'data', 'dao_proposals', DAO_PROPOSAL_ID);

// === Main App Components ===

// 1. Tokenized Incentives / Wallet Dashboard
const SwarmWallet = ({ wallet, onImageUpload, isAuthReady, userId }) => (
  <Card title="My Swarm Contribution & Wallet ($PEST)">
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      <div className="p-4 bg-green-50 text-green-700 rounded-lg shadow-inner">
        <IconText icon={Wallet} className="font-bold text-lg">{wallet.tokens.toFixed(2)} $PEST</IconText>
        <p className="text-sm mt-1">Token Balance</p>
      </div>
      <div className="p-4 bg-yellow-50 text-yellow-700 rounded-lg shadow-inner">
        <IconText icon={Leaf} className="font-bold text-lg">{wallet.verifiedImages}</IconText>
        <p className="text-sm mt-1">Verified Data Points</p>
      </div>
      <div className="p-4 bg-blue-50 text-blue-700 rounded-lg shadow-inner">
        <IconText icon={Zap} className="font-bold text-lg">{wallet.contributionScore}%</IconText>
        <p className="text-sm mt-1">Swarm Contribution Score</p>
      </div>
    </div>
    
    <div className="mb-4">
      <p className="text-xs text-gray-500 truncate mb-2">My User ID (Simulates Wallet Address):</p>
      <div className="p-3 bg-gray-100 rounded-lg text-sm font-mono break-all text-gray-700">{userId || 'Loading...'}</div>
    </div>
    
    <button 
      onClick={onImageUpload}
      disabled={!isAuthReady}
      className={`w-full font-semibold py-3 rounded-xl transition duration-200 shadow-md ${
        isAuthReady 
          ? 'bg-green-600 hover:bg-green-700 text-white hover:shadow-lg' 
          : 'bg-gray-400 text-gray-100 cursor-not-allowed'
      }`}
    >
      {isAuthReady ? 'Contribute Image & Earn $PEST' : 'Connecting to Swarm...'}
    </button>
  </Card>
);

// 2. Decentralized Governance (DAO)
const DaoGovernance = ({ proposal, handleVote, hasVoted, votedOption, isAuthReady }) => {
  const totalVotes = useMemo(() => proposal.votesYes + proposal.votesNo, [proposal]);
  const yesPercent = totalVotes > 0 ? (proposal.votesYes / totalVotes) * 100 : 0;
  const noPercent = totalVotes > 0 ? (proposal.votesNo / totalVotes) * 100 : 0;

  if (!isAuthReady) {
    return <Card title="Decentralized Governance (DAO)"><div className="text-center py-8 text-gray-500 flex justify-center items-center"><Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading DAO Data...</div></Card>;
  }

  return (
    <Card title="Decentralized Governance (DAO) - Vote on AI Parameters" className="max-w-3xl mx-auto">
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-gray-700">{proposal.title}</h3>
        <p className="text-gray-600 text-sm">{proposal.description}</p>
        
        <div className="flex justify-between text-sm font-medium pt-2">
          <IconText icon={Users}>Total Votes: {totalVotes}</IconText>
          <IconText icon={Settings}>Status: <span className="text-green-600">{proposal.status}</span></IconText>
        </div>

        {/* Voting Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm font-medium">
            <span>Yes ({proposal.votesYes})</span>
            <span>No ({proposal.votesNo})</span>
          </div>
          <div className="h-4 bg-red-200 rounded-full overflow-hidden">
            <div 
              className="h-full bg-green-500 transition-all duration-500" 
              style={{ width: `${yesPercent}%` }}
            ></div>
          </div>
          <div className="flex justify-between text-xs text-gray-500">
            <span>{yesPercent.toFixed(1)}%</span>
            <span>{noPercent.toFixed(1)}%</span>
          </div>
        </div>

        {/* Voting Buttons */}
        <div className="flex space-x-4 pt-4">
          <button 
            onClick={() => handleVote('Yes')} 
            disabled={hasVoted}
            className={`flex-1 py-3 rounded-xl font-semibold transition duration-200 ${
              !hasVoted
                ? 'bg-green-500 hover:bg-green-600 text-white'
                : (votedOption === 'Yes' ? 'bg-green-200 text-green-700' : 'bg-gray-200 text-gray-500 cursor-not-allowed')
            }`}
          >
            Vote YES
          </button>
          <button 
            onClick={() => handleVote('No')} 
            disabled={hasVoted}
            className={`flex-1 py-3 rounded-xl font-semibold transition duration-200 ${
              !hasVoted
                ? 'bg-red-500 hover:bg-red-600 text-white'
                : (votedOption === 'No' ? 'bg-red-200 text-red-700' : 'bg-gray-200 text-gray-500 cursor-not-allowed')
            }`}
          >
            Vote NO
          </button>
        </div>
        
        {hasVoted && (
          <div className="p-3 bg-indigo-100 border border-indigo-300 text-indigo-700 rounded-lg text-sm mt-4">
            🗳️ Vote recorded! Your {votedOption} vote was securely recorded on the simulated blockchain (Firestore update).
          </div>
        )}
      </div>
    </Card>
  );
};

// 3. Simulated AI Outbreak Map (Conceptual)
const OutbreakMap = ({ onSimulateUpdate }) => (
    <Card title="Regional Swarm Outbreak Prediction (Mock) - 7-Day Forecast">
        <div className="relative h-64 bg-gray-100 rounded-xl overflow-hidden flex items-center justify-center border-2 border-green-500/50">
            <div className="absolute inset-0 bg-cover bg-center opacity-10" style={{backgroundImage: "url('https://placehold.co/800x600/10B981/ffffff?text=+AI+Outbreak+Map+')"}}></div>
            <div className="text-center p-4">
                <p className="text-4xl font-extrabold text-red-600 animate-pulse">HIGH RISK ZONES</p>
                <p className="text-gray-700 mt-2">Predicted by Edge-Optimized Federated Models (FL)</p>
                <div className="mt-4 space-y-1">
                    <div className="bg-red-500/20 text-red-700 text-sm p-1 rounded-full px-3">Zone A (Maharashtra) - 95% Confidence</div>
                    <div className="bg-orange-500/20 text-orange-700 text-sm p-1 rounded-full px-3">Zone B (Karnataka) - 80% Confidence</div>
                </div>
            </div>
            <div className="absolute top-2 right-2 text-xs text-gray-500 flex items-center space-x-1 p-1 bg-white/70 rounded-md">
                <RefreshCw className="w-3 h-3 text-blue-500" />
                <span>Last FL Update: <span className="font-semibold">2 min ago</span></span>
            </div>
        </div>
        <p className="text-xs text-gray-500 mt-3">This UI simulates the output of the multi-agent AI Swarm model using geo-data and farmer contributions.</p>
        <button onClick={onSimulateUpdate} className="mt-4 bg-blue-500 hover:bg-blue-600 text-white font-semibold py-2 px-4 rounded-xl transition duration-200">
            Simulate New FL Model Update
        </button>
    </Card>
);

// 4. Explainable AI (XAI) Modal Content
const XAIContent = ({ onClose }) => (
    <div className="p-6">
        <h3 className="text-2xl font-bold text-gray-800 mb-4">Explainable AI (XAI) Insights</h3>
        <p className="text-gray-600 mb-4">Here's the visual proof and data factors that led the Federated AI model to predict a disease risk in your uploaded image.</p>
        
        <div className="flex flex-col md:flex-row gap-6">
            {/* Image Simulation */}
            <div className="flex-1">
                <h4 className="font-semibold mb-2">Verified Image & Detection</h4>
                <div className="relative border-4 border-dashed border-gray-300 w-full aspect-square flex items-center justify-center rounded-xl overflow-hidden">
                    <img 
                        src="https://placehold.co/300x300/FEE2E2/DC2626?text=Crop+Leaf" 
                        alt="Crop Leaf" 
                        className="w-full h-full object-cover opacity-50"
                    />
                    {/* Simulated Detection Box (Web3 Verified) */}
                    <div className="absolute top-1/4 left-1/4 w-1/2 h-1/2 border-4 border-red-500 rounded-lg shadow-xl animate-pulse flex items-center justify-center">
                        <span className="text-white text-xs font-bold bg-red-500 px-2 py-0.5 rounded-full">Disease Detected</span>
                    </div>
                </div>
            </div>

            {/* Factors */}
            <div className="flex-1">
                <h4 className="font-semibold mb-2">Confidence Factors (88% Prediction)</h4>
                <div className="space-y-3">
                    <div className="bg-gray-100 p-3 rounded-lg">
                        <p className="text-sm font-medium text-red-600">Visual Features (85% Weight)</p>
                        <p className="text-xs text-gray-500">Strong spectral signature of rust fungus observed.</p>
                    </div>
                    <div className="bg-gray-100 p-3 rounded-lg">
                        <p className="text-sm font-medium text-blue-600">Local Humidity (8% Weight)</p>
                        <p className="text-xs text-gray-500">Reported humidity of 92% favors fungal spread.</p>
                    </div>
                    <div className="bg-gray-100 p-3 rounded-lg">
                        <p className="text-sm font-medium text-yellow-600">Temperature Trend (7% Weight)</p>
                        <p className="text-xs text-gray-500">Stable cool temperatures in region.</p>
                    </div>
                </div>
            </div>
        </div>
        <button 
            onClick={onClose} 
            className="mt-6 w-full bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold py-2 rounded-xl transition duration-200"
        >
            Close Insights
        </button>
    </div>
);


// ===== Add Footer component =====
const Footer = () => (
  <footer className="mt-12">
    <Card className="p-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <div>
          <h4 className="font-semibold mb-2">Frontend</h4>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>React</li>
            <li>Tailwind CSS</li>
            <li>Vite React App</li>
            <li>Lucide Icons</li>
          </ul>
        </div>

        <div>
          <h4 className="font-semibold mb-2">Decentralisation / Backend</h4>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>Firebase Auth & Firestore</li>
            <li>IPFS / Filecoin (decentralised storage)</li>
          </ul>
        </div>

        <div>
          <h4 className="font-semibold mb-2">Blockchain / Smart Contracts</h4>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>Ethereum / EVM compatible chains</li>
            <li>Solidity smart contracts</li>
            <li>ethers.js / web3.js</li>
            <li>Layer-2 (Polygon, Optimism) for low fees</li>
          </ul>
        </div>

        <div>
          <h4 className="font-semibold mb-2">AI, Mobile & Ops</h4>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>TensorFlow Lite / ONNX Runtime (edge inference)</li>
            <li>SHAP / LIME (explainability)</li>
            <li>React Native / Expo (mobile apps)</li>
            <li>Docker, GitHub Actions (CI/CD)</li>
          </ul>
        </div>
      </div>

      <div className="mt-4 text-xs text-gray-500">
        © {new Date().getFullYear()} Decentralized AI Swarm — Paranox Hackathon.
      </div>
    </Card>
  </footer>
);

// 5. Main App Container
const App = () => {
    const [view, setView] = useState('Dashboard');
    const [userId, setUserId] = useState(null);
    const [isAuthReady, setIsAuthReady] = useState(false);
    const [wallet, setWallet] = useState(initialWalletState);
    const [proposal, setProposal] = useState(initialProposal);
    const [modal, setModal] = useState({ isOpen: false, title: '', message: '', isSuccess: false });
    const [votedOption, setVotedOption] = useState(null);

    // --- Authentication and Data Initialization ---
    useEffect(() => {
        if (!auth || !db) return;

        const setupAuth = async () => {
            try {
                if (initialAuthToken) {
                    await signInWithCustomToken(auth, initialAuthToken);
                } else {
                    await signInAnonymously(auth);
                }
            } catch (error) {
                console.error("Firebase Auth failed:", error);
            }
        };

        const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
            if (user) {
                setUserId(user.uid);
            } else {
                // Should not happen if signInAnonymously is successful
                setUserId('anonymous-user-' + Math.random().toString(36).substring(2, 9));
            }
            setIsAuthReady(true);
        });

        setupAuth();
        return () => unsubscribeAuth();
    }, []);

    // --- Real-time Wallet Data Listener (Private Data) ---
    useEffect(() => {
        if (!db || !userId) return; // FIX: Only run if userId is available
        
        const walletRef = getWalletDocRef(userId);

        // Fetch and set initial wallet state, and initialize if it doesn't exist
        const initWallet = async () => {
            try {
                const docSnap = await getDoc(walletRef);
                if (!docSnap.exists()) {
                    // Initialize the user's wallet with the initial state
                    await setDoc(walletRef, { ...initialWalletState, address: userId });
                    setWallet({ ...initialWalletState, address: userId });
                }
            } catch (error) {
                console.error("Wallet Init Error:", error);
            }
        };
        initWallet();

        // Listen for real-time updates
        const unsubscribe = onSnapshot(walletRef, (docSnap) => {
            if (docSnap.exists()) {
                setWallet(docSnap.data());
            } else {
                // Should be initialized above, but as a fallback
                setWallet({ ...initialWalletState, address: userId });
            }
        }, (error) => console.error("Wallet Snapshot Error:", error));

        return () => unsubscribe();
    }, [db, userId]); // FIX: Removed isAuthReady from dependency array, using userId as primary guardrail

    // --- Real-time DAO Proposal Data Listener (Public Data) ---
    useEffect(() => {
        if (!db || !userId) return; // FIX: Only run if userId is available

        const proposalRef = getDaoProposalDocRef();

        const unsubscribe = onSnapshot(proposalRef, async (docSnap) => {
            if (docSnap.exists()) {
                const data = docSnap.data();
                setProposal(data);
                if (userId) {
                    // Check if the current user has already voted
                    if (data.voters && data.voters[userId]) {
                        setVotedOption(data.voters[userId]);
                    } else {
                        setVotedOption(null);
                    }
                }
            } else {
                try {
                    // Initialize DAO proposal if it doesn't exist (e.g., first run)
                    await setDoc(proposalRef, initialProposal);
                    setProposal(initialProposal);
                } catch (error) {
                    console.error("DAO Init Error:", error);
                }
            }
        }, (error) => console.error("DAO Snapshot Error:", error));

        return () => unsubscribe();
    }, [db, userId]); // FIX: Removed isAuthReady from dependency array, using userId as primary guardrail


    // --- Core Functions ---

    const handleImageUpload = useCallback(async () => {
        if (!userId || !db) return;
        
        const walletRef = getWalletDocRef(userId);
        const earnedTokens = parseFloat(((Math.random() * 5) + 1).toFixed(2)); // 1 to 6 tokens

        try {
            await runTransaction(db, async (transaction) => {
                const docSnap = await transaction.get(walletRef);
                const currentData = docSnap.data() || initialWalletState;

                const newTokens = currentData.tokens + earnedTokens;
                const newImages = currentData.verifiedImages + 1;
                const newScore = Math.min(100, currentData.contributionScore + 1);

                transaction.update(walletRef, {
                    tokens: newTokens,
                    verifiedImages: newImages,
                    contributionScore: newScore
                });
            });

            setModal({
            isOpen: true,
            title: (
                <>
                Transaction Confirmed <br />
                (backend pending)
                </>
            ),
            message: `📸 Image verified! ${earnedTokens.toFixed(2)} $PEST tokens rewarded via Smart Contract simulation.`,
            isSuccess: true,
            });

        } catch (e) {
            console.error("Token transaction failed: ", e);
            setModal({
                isOpen: true,
                title: 'Transaction Failed',
                message: 'Could not process token reward. Please try again.',
                isSuccess: false,
            });
        }
    }, [userId, db]);

    const handleVote = useCallback(async (vote) => {
        if (!userId || !db || votedOption) return; // Prevent double voting
        
        const proposalRef = getDaoProposalDocRef();
        
        try {
            await runTransaction(db, async (transaction) => {
                const docSnap = await transaction.get(proposalRef);
                const currentData = docSnap.data();

                if (currentData.voters && currentData.voters[userId]) {
                    throw new Error("User has already voted.");
                }

                const fieldToUpdate = vote === 'Yes' ? 'votesYes' : 'votesNo';

                const newVoters = { ...currentData.voters, [userId]: vote };

                transaction.update(proposalRef, {
                    [fieldToUpdate]: currentData[fieldToUpdate] + 1,
                    voters: newVoters,
                });
            });
            
            // UI state update is handled by onSnapshot, but show success modal
            setModal({
                isOpen: true,
                title: 'DAO Vote Cast',
                message: `Your vote for "${vote}" has been securely recorded on the DAO ledger.`,
                isSuccess: true,
            });

        } catch (e) {
            console.error("DAO vote transaction failed: ", e);
            setModal({
                isOpen: true,
                title: 'Vote Failed',
                message: e.message === "User has already voted." 
                    ? "You have already cast your vote for this proposal."
                    : 'Could not submit your DAO vote. Please try again.',
                isSuccess: false,
            });
        }

    }, [userId, db, votedOption]);

    const handleSimulateFLUpdate = () => {
        setModal({
            isOpen: true,
            title: 'FL Model Update Confirmed',
            message: 'A Swarm Node has successfully merged its locally trained model with the global Federated Learning model. Outbreak predictions are now more accurate.',
            isSuccess: true,
        });
    }

    const renderContent = () => {
        switch (view) {
            case 'Dashboard':
                return (
                    <div className="space-y-8">
                        <h1 className="text-3xl font-bold text-gray-800 border-b pb-2">Swarm AI Dashboard Overview</h1>
                        <p className="text-sm text-gray-700">
                          Farmers lose crops due to unexpected pest outbreaks that spread fast. Solution:
                          Farmers contribute crop images (via mobile apps) to a decentralized blockchain data pool. 
                          Federated AI models (trained locally, no central server) predict pest/disease outbreaks regionally.
                        </p>
                        <SwarmWallet 
                            wallet={wallet} 
                            onImageUpload={handleImageUpload} 
                            isAuthReady={isAuthReady} 
                            userId={userId} 
                        />
                        <OutbreakMap onSimulateUpdate={handleSimulateFLUpdate} />
                        <Card title="Explainable AI (XAI) Feature">
                            <p className="text-gray-600">The mobile app provides real-time XAI insights: it highlights affected areas on the image and explains the confidence factors (e.g., high humidity + low temperature + specific visual features led to the prediction).</p>
                            <button 
                                onClick={() => setModal({ isOpen: true, title: 'XAI Demo', isSuccess: true, content: <XAIContent onClose={() => setModal({ isOpen: false })} /> })}
                                className="mt-4 bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold py-2 px-4 rounded-xl transition duration-200"
                            >
                                View XAI Demo (Click Here)
                            </button>
                        </Card>
                    </div>
                );
            case 'DAO':
                return (
                    <>
                        <h1 className="text-3xl font-bold text-gray-800 border-b pb-2 mb-4">Community Voting</h1>
                        <p className="text-sm text-gray-700 mb-6">Help decide model parameters that affect alert sensitivity. Clear local feedback helps reduce false alarms and protect crops.</p>
                        <DaoGovernance 
                            proposal={proposal} 
                            handleVote={handleVote} 
                            hasVoted={!!votedOption} 
                            votedOption={votedOption} 
                            isAuthReady={isAuthReady}
                        />
                    </>
                );
            default:
                return null;
        }
    };

    return (
        <div 
          className="min-h-screen p-4 sm:p-8 font-['Inter']" 
          style={{
            backgroundImage: `url(${bgImagePath})`,
            backgroundSize: 'cover',
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'center'
          }}
        >
            <div className="max-w-6xl mx-auto">
                {/* Header: round icon + title + subtitle */}
                <header className="flex items-center justify-between mb-6 bg-white/0 p-2 rounded-md">
                  <div className="flex items-center space-x-4">
                    <div className="w-14 h-14 rounded-full overflow-hidden bg-white/80 flex items-center justify-center border border-gray-200 shadow-sm">
                      <img src={headerIconPath} alt="logo" className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <h1 className="text-2xl font-bold text-gray-900">Pest/Disease Outbreak Prediction</h1>
                      <p className="text-xs text-gray-700">Decentralized AI Swarm predictor</p>
                    </div>
                  </div>

                  {/* Page toggles moved to header-right (farmer friendly labels + small technical name) */}
                  <div className="flex space-x-3">
                    <button 
                        onClick={() => setView('Dashboard')} 
                        className={`flex flex-col items-start px-4 py-2 rounded-lg font-semibold transition duration-150 ${view === 'Dashboard' ? 'bg-green-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`}
                    >
                        <span>Field Alerts</span>
                        <span className="text-xs font-normal opacity-80">AI Swarm Dashboard</span>
                    </button>
                    <button 
                        onClick={() => setView('DAO')} 
                        className={`flex flex-col items-start px-4 py-2 rounded-lg font-semibold transition duration-150 ${view === 'DAO' ? 'bg-green-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`}
                    >
                        <span>Community Votes</span>
                        <span className="text-xs font-normal opacity-80">DAO Governance</span>
                    </button>
                  </div>
                </header>

                {/* Content */}
                {renderContent()}
                
            </div>
            
            {/* Custom Modal for Transactions/Alerts */}
            {modal.content ? (
                <div className="fixed inset-0 bg-gray-900 bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full transform transition-all duration-300 scale-100">
                        {modal.content}
                    </div>
                </div>
            ) : (
                <TransactionModal 
                    isOpen={modal.isOpen}
                    onClose={() => setModal({ isOpen: false })}
                    title={modal.title}
                    message={modal.message}
                    isSuccess={modal.isSuccess}
                />
            )}

            {/* Insert Footer */}
            <Footer />

            <style>{`
                /* Load Inter font (best practice for Tailwind) */
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@100..900&display=swap');
                body {
                    font-family: 'Inter', sans-serif;
                }
            `}</style>
        </div>
    );
};

export default App;
