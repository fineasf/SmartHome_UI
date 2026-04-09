import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { GoogleGenAI, Type, FunctionDeclaration } from '@google/genai';
import Markdown from 'react-markdown';
import { 
  Home, 
  Settings, 
  Lightbulb, 
  Wind, 
  Bath, 
  CircleDot, 
  Edit2, 
  Trash2, 
  ShieldCheck, 
  Cloud, 
  Cpu, 
  Check, 
  X, 
  Activity,
  Search,
  Camera,
  Plus,
  Radio,
  Send,
  Server,
  Key,
  Lock,
  ListTodo,
  Coffee,
  Fan,
  ChevronDown,
  ChevronUp,
  Battery,
  Power
} from 'lucide-react';

const TopBar = () => {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="absolute top-6 right-8 z-50 flex items-center gap-4 bg-white/60 backdrop-blur-xl border border-white/80 shadow-sm rounded-full px-5 py-2.5">
      <div className="flex items-center gap-2 text-slate-700 font-medium text-sm">
        <Cloud className="w-5 h-5 text-blue-500" />
        <span>72°F Sunny</span>
      </div>
      <div className="w-px h-4 bg-slate-300"></div>
      <div className="text-slate-700 font-medium text-sm tracking-wide">
        {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      </div>
    </div>
  );
};

const AffectiveStatusPanel = () => {
  return (
    <div className="bg-white/60 backdrop-blur-xl border border-white/80 shadow-sm rounded-3xl p-8 flex flex-col items-center justify-center text-center relative overflow-hidden h-full">
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-teal-400 to-blue-400 opacity-50"></div>
      
      {/* Pulsing Orb */}
      <div className="relative w-48 h-48 flex items-center justify-center mb-10">
        <motion.div 
          animate={{ scale: [1, 1.15, 1], opacity: [0.4, 0.7, 0.4] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          className="absolute inset-0 bg-blue-200/50 rounded-full blur-2xl"
        />
        <motion.div 
          animate={{ scale: [1, 1.08, 1], opacity: [0.6, 0.9, 0.6] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
          className="absolute inset-6 bg-teal-300/40 rounded-full blur-xl"
        />
        <div className="relative z-10 w-24 h-24 bg-gradient-to-br from-teal-100 to-blue-100 rounded-full border-2 border-white shadow-inner flex items-center justify-center">
          <span className="text-4xl">😌</span>
        </div>
      </div>

      <h2 className="text-2xl font-medium text-slate-700 mb-4 flex items-center gap-2">
        <Activity className="w-6 h-6 text-teal-500" /> Live Affective Status
      </h2>

      <div className="mb-6 bg-white/50 px-6 py-4 rounded-2xl border border-white/60 shadow-sm">
        <p className="text-slate-800 font-medium text-xl">Current State:</p>
        <p className="text-lg mt-1">
          <span className="text-blue-600 font-semibold">80% Fatigued</span>, <span className="text-teal-600 font-semibold">10% Stressed</span>.
        </p>
      </div>
    </div>
  );
};

const ChatInterface = ({ devices, tasks, messages, setMessages, onControlDevice, onAddWorkflow }: { devices: any[], tasks: any[], messages: any[], setMessages: any, onControlDevice: any, onAddWorkflow: any }) => {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const chatRef = useRef<any>(null);

  const handleSend = async () => {
    if (!input.trim()) return;
    
    const userMsg = { id: Date.now(), sender: 'user', text: input, hasActions: false };
    setMessages((prev: any) => [...prev, userMsg]);
    const currentInput = input;
    setInput('');
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      if (!chatRef.current) {
        const systemPrompt = `You are the Home AI Agent for EmotionAware Home. 
Current Devices: ${JSON.stringify(devices.map((d: any) => ({ id: d.id, name: d.name, status: d.status })))}
Current Workflows (RAG Memory): ${JSON.stringify(tasks.map((t: any) => ({ task: t.text, active: t.active })))}
User is currently 80% Fatigued and 10% Stressed.
Be helpful, concise, and act as a smart home assistant. You can control devices and add workflows using the provided tools.`;

        const controlDeviceDecl: FunctionDeclaration = {
          name: "controlDevice",
          description: "Update the settings of a specific smart home device.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              deviceId: { type: Type.STRING, description: "The ID of the device. Valid values: 'hue', 'ac', 'tub', 'roborock', 'fan', 'coffee'" },
              intensity: { type: Type.NUMBER, description: "Light intensity (0-100)" },
              color: { type: Type.STRING, description: "Hex color code for light" },
              temp: { type: Type.NUMBER, description: "Temperature setting (for AC or tub)" },
              mode: { type: Type.STRING, description: "Mode setting (e.g., 'Cool', 'Heat', 'Standard', 'Deep')" },
              speed: { type: Type.NUMBER, description: "Fan speed (1-4)" },
              oscillating: { type: Type.BOOLEAN, description: "Fan oscillation" },
              coffeeType: { type: Type.STRING, description: "Type of coffee to brew (e.g., 'Espresso', 'Latte')" },
              startBrewing: { type: Type.BOOLEAN, description: "Set to true to start brewing coffee" }
            },
            required: ["deviceId"]
          }
        };

        const addWorkflowDecl: FunctionDeclaration = {
          name: "addWorkflow",
          description: "Add a new autonomous workflow or routine to the system.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              taskDescription: { type: Type.STRING, description: "The description of the workflow to add, e.g., 'Turn off lights at 10 PM'" }
            },
            required: ["taskDescription"]
          }
        };

        chatRef.current = ai.chats.create({
          model: 'gemini-3.1-pro-preview',
          config: {
            systemInstruction: systemPrompt,
            tools: [{ functionDeclarations: [controlDeviceDecl, addWorkflowDecl] }]
          }
        });
      }

      let response = await chatRef.current.sendMessage({ message: currentInput });

      if (response.functionCalls && response.functionCalls.length > 0) {
        const functionResponses = [];
        for (const call of response.functionCalls) {
          try {
            if (call.name === 'controlDevice') {
              const args = call.args as any;
              onControlDevice(args.deviceId, args);
              functionResponses.push({
                functionResponse: { name: call.name, response: { status: "success", updated: args } }
              });
            } else if (call.name === 'addWorkflow') {
              const args = call.args as any;
              onAddWorkflow(args.taskDescription);
              functionResponses.push({
                functionResponse: { name: call.name, response: { status: "success", added: args.taskDescription } }
              });
            }
          } catch (err) {
            functionResponses.push({
              functionResponse: { name: call.name, response: { status: "error", message: String(err) } }
            });
          }
        }
        
        // Send function results back to the model to get the final text response
        response = await chatRef.current.sendMessage({ message: functionResponses });
      }

      const aiMsg = { id: Date.now() + 1, sender: 'ai', text: response.text, hasActions: false };
      setMessages((prev: any) => [...prev, aiMsg]);
    } catch (error) {
      console.error(error);
      setMessages((prev: any) => [...prev, { id: Date.now() + 1, sender: 'ai', text: "Sorry, I encountered an error connecting to my brain.", hasActions: false }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white/60 backdrop-blur-xl border border-white/80 shadow-sm rounded-3xl flex flex-col h-full overflow-hidden">
      {/* Chat Header */}
      <div className="p-5 border-b border-white/60 bg-white/40 flex items-center gap-4">
        <div className="w-12 h-12 bg-gradient-to-br from-teal-400 to-blue-500 rounded-full flex items-center justify-center text-white shadow-sm">
          <Activity className="w-6 h-6" />
        </div>
        <div>
          <h3 className="font-semibold text-slate-800 text-lg">Home AI Agent</h3>
          <p className="text-sm text-teal-600 flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-teal-500 animate-pulse"></span> Active & Monitoring
          </p>
        </div>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-6">
        {messages.map(msg => (
          <div key={msg.id} className={`flex ${msg.sender === 'ai' ? 'justify-start' : 'justify-end'}`}>
            <div className={`max-w-[85%] rounded-2xl p-5 ${msg.sender === 'ai' ? 'bg-white border border-slate-100 shadow-sm text-slate-700' : 'bg-teal-500 text-white shadow-sm'}`}>
              <div className="text-[15px] leading-relaxed markdown-body">
                <Markdown>{msg.text}</Markdown>
              </div>
              {msg.hasActions && (
                <div className="flex gap-3 mt-5">
                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-teal-50 hover:bg-teal-100 text-teal-700 rounded-xl text-sm font-semibold transition-colors border border-teal-100">
                    <Check className="w-4 h-4" /> Accept
                  </button>
                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl text-sm font-semibold transition-colors border border-slate-200">
                    <X className="w-4 h-4" /> Decline
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Chat Input */}
      <div className="p-5 bg-white/40 border-t border-white/60">
        <div className="flex items-center gap-3 bg-white rounded-full p-2 border border-slate-200 shadow-sm">
          <button className="p-2.5 text-slate-400 hover:text-teal-500 transition-colors rounded-full hover:bg-slate-50">
            <Plus className="w-6 h-6" />
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Message Home AI..."
            className="flex-1 bg-transparent border-none focus:outline-none text-[15px] text-slate-700 px-2"
            disabled={isLoading}
          />
          <button 
            onClick={handleSend}
            disabled={isLoading}
            className="p-2.5 bg-teal-500 hover:bg-teal-600 text-white rounded-full transition-colors shadow-sm disabled:opacity-50"
          >
            <Send className="w-5 h-5 ml-0.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

const ActiveEnvironmentWidget = ({ devices, hueState, setHueState, acState, setAcState, tubState, setTubState, cleanerState, setCleanerState, fanState, setFanState, coffeeState, setCoffeeState }: any) => {
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);

  const selectedDevice = devices.find((d: any) => d.id === selectedDeviceId);

  const renderControls = (device: any) => {
    if (!device) return null;
    switch (device.type) {
      case 'light':
        return (
          <div className="flex flex-col gap-6">
            <div>
              <div className="flex justify-between items-center mb-3"><span className="text-sm font-medium text-slate-600">Intensity</span><span className="text-sm font-bold text-slate-800">{hueState.intensity}%</span></div>
              <input type="range" min="0" max="100" value={hueState.intensity} onChange={e => setHueState({...hueState, intensity: parseInt(e.target.value)})} className="w-full accent-amber-500" />
            </div>
            <div>
              <div className="flex justify-between items-center mb-3"><span className="text-sm font-medium text-slate-600">Color</span></div>
              <div className="flex items-center justify-center">
                <div className="relative w-32 h-32 rounded-full overflow-hidden border-4 border-slate-100 shadow-inner">
                  <input 
                    type="color" 
                    value={hueState.color} 
                    onChange={e => setHueState({...hueState, color: e.target.value})}
                    className="absolute top-[-50%] left-[-50%] w-[200%] h-[200%] cursor-pointer border-none p-0"
                  />
                </div>
              </div>
              <p className="text-center text-xs text-slate-400 mt-3">Click circle to select color</p>
            </div>
          </div>
        );
      case 'ac':
        return (
          <div className="flex flex-col gap-6">
            <div>
              <div className="flex justify-between items-center mb-4"><span className="text-sm font-medium text-slate-600">Temperature</span><span className="text-2xl font-bold text-blue-600">{acState.temp}°F</span></div>
              <div className="flex gap-4">
                <button onClick={() => setAcState({...acState, temp: acState.temp - 1})} className="flex-1 py-3 bg-slate-50 border border-slate-200 rounded-2xl hover:bg-slate-100 transition-colors text-xl font-medium text-slate-700">-</button>
                <button onClick={() => setAcState({...acState, temp: acState.temp + 1})} className="flex-1 py-3 bg-slate-50 border border-slate-200 rounded-2xl hover:bg-slate-100 transition-colors text-xl font-medium text-slate-700">+</button>
              </div>
            </div>
            <div>
              <span className="text-sm font-medium text-slate-600 mb-3 block">Mode</span>
              <div className="grid grid-cols-2 gap-3">
                {['Cool', 'Heat', 'Fan', 'Auto'].map(m => (
                  <button 
                    key={m} 
                    onClick={() => setAcState({...acState, mode: m})}
                    className={`py-3 text-sm font-medium rounded-xl transition-colors ${acState.mode === m ? 'bg-blue-500 text-white shadow-md shadow-blue-500/20' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </div>
        );
      case 'tub':
        return (
          <div className="flex flex-col gap-6">
            <div>
              <div className="flex justify-between items-center mb-3"><span className="text-sm font-medium text-slate-600">Target Temperature</span><span className="text-xl font-bold text-teal-600">{tubState.temp}°F</span></div>
              <input type="range" min="90" max="104" value={tubState.temp} onChange={e => setTubState({temp: parseInt(e.target.value)})} className="w-full accent-teal-500" />
            </div>
          </div>
        );
      case 'cleaner':
        return (
          <div className="flex flex-col gap-6">
            <div>
              <div className="flex justify-between items-center mb-2"><span className="text-sm font-medium text-slate-600">Battery</span><span className="text-sm font-bold text-emerald-600 flex items-center gap-1"><Battery className="w-4 h-4"/> {cleanerState.battery}%</span></div>
              <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden shadow-inner"><div className="bg-emerald-500 h-full rounded-full transition-all" style={{width: `${cleanerState.battery}%`}}></div></div>
            </div>
            <div>
              <span className="text-sm font-medium text-slate-600 mb-3 block">Cleaning Mode</span>
              <div className="grid grid-cols-3 gap-2">
                {['Standard', 'Deep', 'Quiet'].map(m => (
                  <button 
                    key={m} 
                    onClick={() => setCleanerState({...cleanerState, mode: m})}
                    className={`py-3 text-xs font-medium rounded-xl transition-colors ${cleanerState.mode === m ? 'bg-slate-800 text-white shadow-md shadow-slate-800/20' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </div>
        );
      case 'fan':
        return (
          <div className="flex flex-col gap-6">
            <div>
              <div className="flex justify-between items-center mb-3"><span className="text-sm font-medium text-slate-600">Speed Level</span><span className="text-lg font-bold text-cyan-600">{fanState.speed}</span></div>
              <input type="range" min="1" max="4" value={fanState.speed} onChange={e => setFanState({...fanState, speed: parseInt(e.target.value)})} className="w-full accent-cyan-500" />
            </div>
            <button 
              onClick={() => setFanState({...fanState, oscillating: !fanState.oscillating})}
              className={`w-full py-3.5 rounded-xl text-sm font-medium transition-colors ${fanState.oscillating ? 'bg-cyan-500 text-white shadow-md shadow-cyan-500/20' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'}`}
            >
              {fanState.oscillating ? 'Oscillation: ON' : 'Oscillation: OFF'}
            </button>
          </div>
        );
      case 'coffee':
        return (
          <div className="flex flex-col gap-6">
            <div>
              <div className="flex justify-between items-center mb-4"><span className="text-sm font-medium text-slate-600">Status</span><span className={`text-sm font-bold ${coffeeState.brewing ? 'text-amber-500 animate-pulse' : 'text-emerald-600'}`}>{coffeeState.brewing ? 'Brewing...' : 'Ready to brew'}</span></div>
              <span className="text-sm font-medium text-slate-600 mb-3 block">Coffee Type</span>
              <div className="grid grid-cols-2 gap-3">
                {['Espresso', 'Cappuccino', 'Latte', 'Americano'].map(m => (
                  <button 
                    key={m} 
                    onClick={() => setCoffeeState({...coffeeState, type: m})}
                    disabled={coffeeState.brewing}
                    className={`py-3 text-sm font-medium rounded-xl transition-colors ${coffeeState.type === m ? 'bg-stone-800 text-white shadow-md shadow-stone-800/20' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'} disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <button 
              onClick={() => {
                if (!coffeeState.brewing) {
                  setCoffeeState({...coffeeState, brewing: true});
                  setTimeout(() => setCoffeeState(s => ({...s, brewing: false})), 3000);
                }
              }}
              disabled={coffeeState.brewing}
              className={`w-full py-4 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${coffeeState.brewing ? 'bg-amber-100 text-amber-700 cursor-not-allowed' : 'bg-stone-800 hover:bg-stone-900 text-white shadow-lg shadow-stone-800/20'}`}
            >
              <Power className={`w-5 h-5 ${coffeeState.brewing ? 'animate-spin' : ''}`}/> 
              {coffeeState.brewing ? 'Brewing...' : 'Start Brewing'}
            </button>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <>
      <div className="bg-white/60 backdrop-blur-xl border border-white/80 shadow-sm rounded-3xl p-8 flex flex-col h-full overflow-hidden">
        <h2 className="text-xl font-medium text-slate-700 mb-6 flex items-center gap-2 shrink-0">
          <Home className="w-6 h-6 text-blue-500" /> Active Environment
        </h2>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 overflow-y-auto pr-2 pb-2">
          {devices.map((dev) => (
            <div 
              key={dev.id} 
              className="flex items-center gap-4 p-4 rounded-2xl bg-white/40 border border-white/60 hover:bg-white/80 transition-colors cursor-pointer shadow-sm hover:shadow" 
              onClick={() => setSelectedDeviceId(dev.id)}
            >
              <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${dev.bg}`}>
                <dev.icon className={`w-6 h-6 ${dev.color}`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[15px] font-semibold text-slate-800 truncate">{dev.name}</p>
                <p className="text-sm text-slate-500 mt-0.5 truncate">{dev.status}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {selectedDevice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4" onClick={() => setSelectedDeviceId(null)}>
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }} 
            animate={{ opacity: 1, scale: 1, y: 0 }} 
            className="bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${selectedDevice.bg}`}>
                  <selectedDevice.icon className={`w-5 h-5 ${selectedDevice.color}`} />
                </div>
                <h3 className="font-semibold text-slate-800 text-lg">{selectedDevice.name}</h3>
              </div>
              <button onClick={() => setSelectedDeviceId(null)} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-full transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              {renderControls(selectedDevice)}
            </div>
          </motion.div>
        </div>
      )}
    </>
  );
};

const AutonomousTasksWidget = ({ tasks, setTasks }: any) => {
  const [newTaskText, setNewTaskText] = useState("");

  const toggleTask = (id: number) => {
    setTasks(tasks.map((t: any) => t.id === id ? { ...t, active: !t.active } : t));
  };

  const addTask = () => {
    if (newTaskText.trim()) {
      setTasks([...tasks, { id: Date.now(), text: newTaskText, active: true }]);
      setNewTaskText("");
    }
  };

  return (
    <div className="bg-white/60 backdrop-blur-xl border border-white/80 shadow-sm rounded-3xl p-8 flex flex-col h-full overflow-hidden">
      <h2 className="text-xl font-medium text-slate-700 mb-6 flex items-center gap-2 shrink-0">
        <ListTodo className="w-6 h-6 text-indigo-500" /> Autonomous Agent Workflow
      </h2>

      <div className="flex flex-col gap-3 overflow-y-auto pr-2 pb-4 flex-1">
        {tasks.map(task => (
          <div key={task.id} className="group flex items-center gap-4 bg-white/50 border border-white/60 rounded-2xl p-4 hover:bg-white/80 transition-colors">
            <div 
              onClick={() => toggleTask(task.id)}
              className={`w-10 h-6 rounded-full flex items-center p-1 cursor-pointer transition-colors shrink-0 ${task.active ? 'bg-teal-500' : 'bg-slate-300'}`}
            >
              <div className={`w-4 h-4 bg-white rounded-full shadow-sm transform transition-transform ${task.active ? 'translate-x-4' : 'translate-x-0'}`} />
            </div>
            <p className={`text-[14px] leading-snug ${task.active ? 'text-slate-700' : 'text-slate-400'}`}>{task.text}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 pt-4 border-t border-slate-200/50 shrink-0">
        <div className="flex gap-2">
          <input 
            type="text" 
            value={newTaskText}
            onChange={(e) => setNewTaskText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addTask()}
            placeholder="Add new workflow..." 
            className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all shadow-sm"
          />
          <button 
            onClick={addTask}
            className="bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl px-4 py-2.5 flex items-center justify-center transition-colors shadow-sm"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

const LearnedRoutinesWidget = ({ title = "Learned Routines" }: { title?: string }) => {
  const routines = [
    { id: 1, text: "Prefers Lavender essential oil on stressful Wednesday evenings." },
    { id: 2, text: "Usually wakes up between 7:00 AM - 7:30 AM." }
  ];

  return (
    <div className="bg-white shadow-md border border-slate-100 rounded-3xl p-8 flex flex-col h-full">
      <h2 className="text-xl font-medium text-slate-700 mb-6 flex items-center gap-2">
        <ListTodo className="w-6 h-6 text-slate-500" /> {title}
      </h2>

      <div className="flex flex-col gap-4 flex-1">
        {routines.map(routine => (
          <div key={routine.id} className="group relative bg-slate-50 border border-slate-100 rounded-2xl p-5 hover:bg-slate-100 transition-colors">
            <p className="text-[15px] text-slate-600 pr-14 leading-relaxed">{routine.text}</p>
            <div className="absolute top-5 right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button className="p-2 text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors">
                <Edit2 className="w-4 h-4" />
              </button>
              <button className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 pt-5 border-t border-slate-200/50 text-center">
        <p className="text-sm text-slate-400 flex items-center justify-center gap-2">
          <ShieldCheck className="w-4 h-4" /> You have absolute control over your behavioral data.
        </p>
      </div>
    </div>
  );
};

const ProcessingSettings = () => {
  const [activeEngine, setActiveEngine] = useState<'edge' | 'cloud'>('edge');
  const [configView, setConfigView] = useState<'edge' | 'cloud'>('edge');
  const [dataMasking, setDataMasking] = useState(true);

  return (
    <div className="max-w-3xl">
      <h2 className="text-2xl font-medium text-slate-800 mb-8 flex items-center gap-3">
        <Cpu className="w-7 h-7 text-indigo-500" /> System Processing & Privacy
      </h2>

      {/* Active Engine Master Switch */}
      <div className="mb-8 p-6 bg-white rounded-3xl border border-slate-200 shadow-sm flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-800">Active Processing Engine</h3>
          <p className="text-sm text-slate-500 mt-1">Select which engine handles primary requests</p>
        </div>
        <div className="relative bg-slate-100/80 rounded-2xl p-1.5 flex items-center border border-slate-200/50 w-64">
          <div className={`absolute top-1.5 bottom-1.5 w-[calc(50%-6px)] bg-white rounded-xl shadow-sm transition-all duration-300 ease-out ${activeEngine === 'cloud' ? 'left-[calc(50%+2px)]' : 'left-1.5'}`} />
          <button onClick={() => setActiveEngine('edge')} className={`relative z-10 flex-1 py-2.5 text-sm font-medium flex items-center justify-center gap-2 transition-colors ${activeEngine === 'edge' ? 'text-indigo-600' : 'text-slate-500'}`}>
            <Server className="w-4 h-4" /> Edge
          </button>
          <button onClick={() => setActiveEngine('cloud')} className={`relative z-10 flex-1 py-2.5 text-sm font-medium flex items-center justify-center gap-2 transition-colors ${activeEngine === 'cloud' ? 'text-indigo-600' : 'text-slate-500'}`}>
            <Cloud className="w-4 h-4" /> Cloud
          </button>
        </div>
      </div>

      {/* Configuration Tabs */}
      <div className="flex items-center gap-4 mb-6 border-b border-slate-200 pb-4">
        <h3 className="text-lg font-medium text-slate-800">Configuration</h3>
        <div className="flex gap-2 ml-auto">
          <button 
            onClick={() => setConfigView('edge')} 
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${configView === 'edge' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            Local Edge
          </button>
          <button 
            onClick={() => setConfigView('cloud')} 
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${configView === 'cloud' ? 'bg-blue-50 text-blue-700' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            Cloud LLM
          </button>
        </div>
      </div>

      {configView === 'edge' ? (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <div className="bg-indigo-50/50 rounded-3xl p-8 border border-indigo-100/50">
            <h3 className="text-base font-semibold text-indigo-800 mb-4 flex items-center gap-2">
              <Lock className="w-5 h-5"/> Privacy Status: Maximum
            </h3>
            <p className="text-[15px] text-slate-600 leading-relaxed mb-8">
              Zero camera or audio data is leaving the house. All processing is handled locally on your designated edge device.
            </p>
            <div className="grid grid-cols-2 gap-5">
              <div className="bg-white p-5 rounded-2xl border border-indigo-100 shadow-sm">
                <p className="text-sm text-slate-400 mb-1.5">Host Device</p>
                <p className="text-[15px] font-medium text-slate-800">User-PC-Main (RTX 4090)</p>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-indigo-100 shadow-sm">
                <p className="text-sm text-slate-400 mb-1.5">Active Model</p>
                <p className="text-[15px] font-medium text-slate-800">Gemma-4-26B-A4B Q4_K_M</p>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-indigo-100 shadow-sm">
                <p className="text-sm text-slate-400 mb-1.5">Dispatcher Model</p>
                <p className="text-[15px] font-medium text-slate-800">Qwen-3.5-0.8B</p>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-indigo-100 shadow-sm">
                <p className="text-sm text-slate-400 mb-1.5">Delegation Status</p>
                <p className="text-[15px] font-medium text-teal-600">Active (Auto-Routing)</p>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-indigo-100 shadow-sm">
                <p className="text-sm text-slate-400 mb-1.5">VRAM Allocation</p>
                <p className="text-[15px] font-medium text-slate-800">22.4 GB / 24.0 GB</p>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-indigo-100 shadow-sm">
                <p className="text-sm text-slate-400 mb-1.5">Latency</p>
                <p className="text-[15px] font-medium text-teal-600">12ms (Local Network)</p>
              </div>
            </div>
          </div>
        </motion.div>
      ) : (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <div className="bg-blue-50/50 rounded-3xl p-8 border border-blue-100/50">
            <h3 className="text-base font-semibold text-blue-800 mb-4 flex items-center gap-2">
              <Cloud className="w-5 h-5"/> Privacy Status: Cloud Connected
            </h3>
            <p className="text-[15px] text-slate-600 leading-relaxed mb-8">
              Anonymized context is sent to the cloud for maximum intelligence and reasoning capabilities.
            </p>
            
            <div className="space-y-6">
              {/* Data Masking Option */}
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-2">Data Masking (PII Protection)</label>
                <div className="flex items-center justify-between p-4 bg-white border border-slate-200 rounded-2xl shadow-sm">
                  <div>
                    <p className="text-[15px] font-medium text-slate-800">Anonymize Context</p>
                    <p className="text-sm text-slate-500 mt-0.5">Automatically mask names, locations, and sensitive data before sending to cloud.</p>
                  </div>
                  <button 
                    onClick={() => setDataMasking(!dataMasking)}
                    className={`w-12 h-6 rounded-full transition-colors relative shrink-0 ${dataMasking ? 'bg-teal-500' : 'bg-slate-300'}`}
                  >
                    <div className={`absolute top-1 bottom-1 w-4 bg-white rounded-full transition-all ${dataMasking ? 'left-7' : 'left-1'}`} />
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-600 mb-2">API Key</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Key className="w-5 h-5 text-slate-400" />
                  </div>
                  <input 
                    type="password" 
                    placeholder="sk-..." 
                    className="w-full pl-12 pr-4 py-3.5 bg-white border border-slate-200 rounded-2xl text-[15px] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm" 
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-600 mb-2">Cloud LLM Model</label>
                <select className="w-full px-4 py-3.5 bg-white border border-slate-200 rounded-2xl text-[15px] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-700 shadow-sm">
                  <optgroup label="Google">
                    <option>Gemini 3.1 pro</option>
                    <option>Gemini 3.1 flash</option>
                    <option>Gemini 3.1 flash lite</option>
                  </optgroup>
                  <optgroup label="Anthropic">
                    <option>Claude 4.6 opus</option>
                    <option>Claude 4.6 sonnet</option>
                    <option>Claude 4.6 haiku</option>
                    <option>Claude 4.5 opus</option>
                    <option>Claude 4.5 sonnet</option>
                    <option>Claude 4.5 haiku</option>
                  </optgroup>
                  <optgroup label="OpenAI">
                    <option>gpt-5.4</option>
                    <option>gpt-5.4 mini</option>
                    <option>gpt-5</option>
                  </optgroup>
                </select>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};

const SettingsView = () => {
  const [activeTab, setActiveTab] = useState('processing');

  return (
    <div className="flex h-full gap-8">
      {/* Settings Sidebar */}
      <div className="w-72 bg-white/60 backdrop-blur-xl border border-white/80 shadow-sm rounded-3xl p-5 flex flex-col gap-2 shrink-0">
        <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 px-4 pt-2">Settings Menu</h2>
        
        <button 
          onClick={() => setActiveTab('processing')} 
          className={`flex items-center gap-3 px-4 py-3.5 rounded-2xl text-[15px] font-medium transition-colors ${activeTab === 'processing' ? 'bg-white text-teal-600 shadow-sm border border-slate-100' : 'text-slate-500 hover:bg-white/50 border border-transparent'}`}
        >
          <Cpu className="w-5 h-5" /> System Processing & Privacy
        </button>
        
        <button 
          onClick={() => setActiveTab('memory')} 
          className={`flex items-center gap-3 px-4 py-3.5 rounded-2xl text-[15px] font-medium transition-colors ${activeTab === 'memory' ? 'bg-white text-teal-600 shadow-sm border border-slate-100' : 'text-slate-500 hover:bg-white/50 border border-transparent'}`}
        >
          <Settings className="w-5 h-5" /> RAG Memory & Habits
        </button>
        
        <button 
          onClick={() => setActiveTab('general')} 
          className={`flex items-center gap-3 px-4 py-3.5 rounded-2xl text-[15px] font-medium transition-colors ${activeTab === 'general' ? 'bg-white text-teal-600 shadow-sm border border-slate-100' : 'text-slate-500 hover:bg-white/50 border border-transparent'}`}
        >
          <ShieldCheck className="w-5 h-5" /> General Options
        </button>
      </div>

      {/* Settings Content */}
      <div className="flex-1 bg-white/60 backdrop-blur-xl border border-white/80 shadow-sm rounded-3xl p-10 overflow-y-auto">
        {activeTab === 'processing' && <ProcessingSettings />}
        {activeTab === 'memory' && <LearnedRoutinesWidget title="RAG Memory & Habits" />}
        {activeTab === 'general' && (
          <div>
            <h2 className="text-2xl font-medium text-slate-800 mb-6">General Options</h2>
            <p className="text-slate-500">Other system configurations will appear here.</p>
          </div>
        )}
      </div>
    </div>
  );
};

const MatterDiscoveryWidget = () => {
  return (
    <div className="max-w-3xl mx-auto w-full">
      <div className="bg-white/60 backdrop-blur-xl border border-white/80 shadow-sm rounded-3xl p-8 flex flex-col items-center text-center">
        <h2 className="text-2xl font-medium text-slate-800 mb-2">Universal Linkage</h2>
        <p className="text-slate-500 mb-8 text-base">(Matter Auto-Discovery)</p>

        {/* Radar Animation */}
        <div className="relative w-56 h-56 flex items-center justify-center mb-8">
          {/* Concentric circles */}
          <div className="absolute inset-0 border border-teal-200/50 rounded-full"></div>
          <div className="absolute inset-8 border border-teal-200/50 rounded-full"></div>
          <div className="absolute inset-16 border border-teal-200/50 rounded-full"></div>
          
          {/* Scanning sweep */}
          <motion.div 
            animate={{ rotate: 360 }}
            transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
            className="absolute inset-0 rounded-full"
            style={{
              background: 'conic-gradient(from 0deg, transparent 70%, rgba(45, 212, 191, 0.2) 100%)',
            }}
          >
            <div className="absolute top-0 left-1/2 w-0.5 h-1/2 bg-teal-400 origin-bottom transform -translate-x-1/2"></div>
          </motion.div>

          <div className="relative z-10 w-14 h-14 bg-teal-500 rounded-full flex items-center justify-center shadow-xl shadow-teal-500/30 text-white">
            <Search className="w-6 h-6" />
          </div>
        </div>

        <p className="text-teal-600 font-medium mb-8 animate-pulse text-base">Scanning local Wi-Fi for new smart devices...</p>

        <div className="w-full max-w-lg text-left">
          <h3 className="text-sm font-semibold text-slate-500 mb-3 uppercase tracking-wider">Found Devices</h3>
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 2 }}
            className="bg-white/80 border border-teal-100 rounded-2xl p-4 flex items-center justify-between shadow-sm"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-slate-600">
                <Camera className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[15px] font-medium text-slate-800">XIAOMI Smart Camera C302</p>
                <p className="text-sm text-teal-600 mt-0.5">Ready to connect via Matter</p>
              </div>
            </div>
            <button className="w-10 h-10 bg-teal-50 hover:bg-teal-100 text-teal-600 rounded-full flex items-center justify-center transition-colors">
              <Plus className="w-5 h-5" />
            </button>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [currentView, setCurrentView] = useState<'home' | 'affective' | 'matter' | 'settings'>('home');

  // Lifted state
  const [hueState, setHueState] = useState({ intensity: 30, color: '#f59e0b' });
  const [acState, setAcState] = useState({ temp: 72, mode: 'Cool' });
  const [tubState, setTubState] = useState({ temp: 102 });
  const [cleanerState, setCleanerState] = useState({ mode: 'Standard', battery: 85 });
  const [fanState, setFanState] = useState({ speed: 2, oscillating: false });
  const [coffeeState, setCoffeeState] = useState({ type: 'Espresso', brewing: false });

  const devices = [
    { id: 'hue', type: 'light', name: "Philips Hue", status: `Intensity: ${hueState.intensity}%`, icon: Lightbulb, color: "text-amber-500", bg: "bg-amber-50" },
    { id: 'ac', type: 'ac', name: "Xiaomi AC", status: `${acState.temp}°F • ${acState.mode}`, icon: Wind, color: "text-blue-500", bg: "bg-blue-50" },
    { id: 'tub', type: 'tub', name: "Smart Tub", status: `Target: ${tubState.temp}°F`, icon: Bath, color: "text-teal-500", bg: "bg-teal-50" },
    { id: 'roborock', type: 'cleaner', name: "Roborock Saros Z70", status: `Battery: ${cleanerState.battery}% • ${cleanerState.mode}`, icon: CircleDot, color: "text-slate-500", bg: "bg-slate-100" },
    { id: 'fan', type: 'fan', name: "Xiaomi Fan", status: `Speed: ${fanState.speed} ${fanState.oscillating ? '• Osc' : ''}`, icon: Fan, color: "text-cyan-500", bg: "bg-cyan-50" },
    { id: 'coffee', type: 'coffee', name: "Siemens EQ700", status: coffeeState.brewing ? `Brewing ${coffeeState.type}...` : `Ready • ${coffeeState.type}`, icon: Coffee, color: "text-stone-500", bg: "bg-stone-100" },
  ];

  const [tasks, setTasks] = useState([
    { id: 1, text: "Refill coffee machine at 07:00 AM", active: true },
    { id: 2, text: "Adjust room moisture when user wakes up", active: true },
    { id: 3, text: "Start cleaning routine after user leaves house", active: true },
    { id: 4, text: "Check inventory at 08:00 PM", active: false },
    { id: 5, text: "Shut down fan and AC when user leaves", active: true },
    { id: 6, text: "Turn on AC and set temp at 05:30 PM", active: true }
  ]);

  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'ai',
      text: "You seem exhausted. I have prepared the 'Relaxation Scene'. Would you like to activate it?",
      hasActions: true
    }
  ]);

  const handleControlDevice = (deviceId: string, settings: any) => {
    if (deviceId === 'hue') {
      setHueState(prev => ({ 
        intensity: settings.intensity !== undefined ? settings.intensity : prev.intensity, 
        color: settings.color !== undefined ? settings.color : prev.color 
      }));
    }
    if (deviceId === 'ac') {
      setAcState(prev => ({
        temp: settings.temp !== undefined ? settings.temp : prev.temp,
        mode: settings.mode !== undefined ? settings.mode : prev.mode
      }));
    }
    if (deviceId === 'tub') {
      setTubState(prev => ({
        temp: settings.temp !== undefined ? settings.temp : prev.temp
      }));
    }
    if (deviceId === 'roborock') {
      setCleanerState(prev => ({
        ...prev,
        mode: settings.mode !== undefined ? settings.mode : prev.mode
      }));
    }
    if (deviceId === 'fan') {
      setFanState(prev => ({
        speed: settings.speed !== undefined ? settings.speed : prev.speed,
        oscillating: settings.oscillating !== undefined ? settings.oscillating : prev.oscillating
      }));
    }
    if (deviceId === 'coffee') {
      setCoffeeState(prev => ({
        type: settings.coffeeType !== undefined ? settings.coffeeType : prev.type,
        brewing: settings.startBrewing !== undefined ? settings.startBrewing : prev.brewing
      }));
      if (settings.startBrewing) {
        setTimeout(() => setCoffeeState(s => ({ ...s, brewing: false })), 3000);
      }
    }
  };

  const handleAddWorkflow = (taskDescription: string) => {
    setTasks(prev => [...prev, { id: Date.now(), text: taskDescription, active: true }]);
  };

  return (
    <div className="flex h-screen bg-[#f8fafc] text-slate-800 font-sans overflow-hidden relative">
      <TopBar />
      {/* Background ambient gradients */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-teal-200/30 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-200/30 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute top-[20%] right-[10%] w-[20%] h-[20%] bg-amber-100/30 rounded-full blur-[100px] pointer-events-none"></div>

      {/* Left Nav */}
      <nav className="w-24 flex flex-col items-center py-8 gap-6 bg-white/40 backdrop-blur-2xl border-r border-white/60 z-10 shrink-0">
        <div className="w-12 h-12 bg-gradient-to-br from-teal-400 to-blue-500 rounded-2xl shadow-lg flex items-center justify-center text-white font-bold text-2xl mb-6">
          E
        </div>
        
        <button 
          onClick={() => setCurrentView('home')} 
          className={`p-3.5 rounded-2xl transition-all relative group ${currentView === 'home' ? 'bg-white shadow-sm text-teal-600' : 'text-slate-400 hover:text-slate-600 hover:bg-white/50'}`}
        >
          <Home className="w-7 h-7" />
          <span className="absolute left-16 top-1/2 -translate-y-1/2 bg-slate-800 text-white text-sm px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap transition-opacity shadow-lg z-50">Environment & Workflow</span>
        </button>

        <button 
          onClick={() => setCurrentView('affective')} 
          className={`p-3.5 rounded-2xl transition-all relative group ${currentView === 'affective' ? 'bg-white shadow-sm text-teal-600' : 'text-slate-400 hover:text-slate-600 hover:bg-white/50'}`}
        >
          <Activity className="w-7 h-7" />
          <span className="absolute left-16 top-1/2 -translate-y-1/2 bg-slate-800 text-white text-sm px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap transition-opacity shadow-lg z-50">Affective Status</span>
        </button>
        
        <button 
          onClick={() => setCurrentView('matter')} 
          className={`p-3.5 rounded-2xl transition-all relative group ${currentView === 'matter' ? 'bg-white shadow-sm text-teal-600' : 'text-slate-400 hover:text-slate-600 hover:bg-white/50'}`}
        >
          <Radio className="w-7 h-7" />
          <span className="absolute left-16 top-1/2 -translate-y-1/2 bg-slate-800 text-white text-sm px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap transition-opacity shadow-lg z-50">Universal Linkage</span>
        </button>

        <div className="flex-1"></div>

        <button 
          onClick={() => setCurrentView('settings')} 
          className={`p-3.5 rounded-2xl transition-all relative group ${currentView === 'settings' ? 'bg-white shadow-sm text-teal-600' : 'text-slate-400 hover:text-slate-600 hover:bg-white/50'}`}
        >
          <Settings className="w-7 h-7" />
          <span className="absolute left-16 top-1/2 -translate-y-1/2 bg-slate-800 text-white text-sm px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap transition-opacity shadow-lg z-50">Settings</span>
        </button>
      </nav>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-hidden z-10">
        <div className="max-w-7xl mx-auto h-full flex flex-col">
          <header className="mb-8 shrink-0">
            <h1 className="text-3xl font-semibold text-slate-800 tracking-tight">EmotionAware Home</h1>
            <p className="text-slate-500 text-base mt-1.5">
              {currentView === 'home' && 'Environment & Workflow'}
              {currentView === 'affective' && 'Live Affective Status & Agent'}
              {currentView === 'matter' && 'Device Configuration'}
              {currentView === 'settings' && 'System Settings'}
            </p>
          </header>

          <div className="flex-1 min-h-0">
            {currentView === 'home' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-full">
                <ActiveEnvironmentWidget 
                  devices={devices}
                  hueState={hueState} setHueState={setHueState}
                  acState={acState} setAcState={setAcState}
                  tubState={tubState} setTubState={setTubState}
                  cleanerState={cleanerState} setCleanerState={setCleanerState}
                  fanState={fanState} setFanState={setFanState}
                  coffeeState={coffeeState} setCoffeeState={setCoffeeState}
                />
                <AutonomousTasksWidget tasks={tasks} setTasks={setTasks} />
              </div>
            )}
            
            {currentView === 'affective' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-full">
                <AffectiveStatusPanel />
                <ChatInterface 
                  devices={devices} 
                  tasks={tasks} 
                  messages={messages} 
                  setMessages={setMessages}
                  onControlDevice={handleControlDevice}
                  onAddWorkflow={handleAddWorkflow}
                />
              </div>
            )}

            {currentView === 'settings' && <SettingsView />}

            {currentView === 'matter' && (
              <div className="h-full overflow-y-auto flex flex-col pb-8">
                <div className="m-auto w-full">
                  <MatterDiscoveryWidget />
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
