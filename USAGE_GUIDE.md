# Complete Usage Guide - @jutech-devs/hooks

## 🔧 Basic Utilities

### useToggle
```tsx
import { useToggle } from '@jutech-devs/hooks';

function Modal() {
  const [isOpen, { toggle, setTrue, setFalse }] = useToggle(false);
  
  return (
    <>
      <button onClick={toggle}>Toggle Modal</button>
      <button onClick={setTrue}>Open Modal</button>
      <button onClick={setFalse}>Close Modal</button>
      {isOpen && <div className="modal">Modal Content</div>}
    </>
  );
}
```

### useDebounce
```tsx
import { useDebounce } from '@jutech-devs/hooks';

function SearchBox() {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 500);
  
  useEffect(() => {
    if (debouncedQuery) {
      // API call only happens after 500ms of no typing
      searchAPI(debouncedQuery);
    }
  }, [debouncedQuery]);
  
  return <input value={query} onChange={e => setQuery(e.target.value)} />;
}
```

### usePrevious
```tsx
import { usePrevious } from '@jutech-devs/hooks';

function Counter() {
  const [count, setCount] = useState(0);
  const prevCount = usePrevious(count);
  
  return (
    <div>
      <p>Current: {count}</p>
      <p>Previous: {prevCount}</p>
      <button onClick={() => setCount(count + 1)}>Increment</button>
    </div>
  );
}
```

### useCountdown
```tsx
import { useCountdown } from '@jutech-devs/hooks';

function Timer() {
  const { time, isRunning, start, pause, reset } = useCountdown(60);
  
  return (
    <div>
      <h2>{time} seconds</h2>
      <button onClick={start} disabled={isRunning}>Start</button>
      <button onClick={pause} disabled={!isRunning}>Pause</button>
      <button onClick={reset}>Reset</button>
    </div>
  );
}
```

### useHover
```tsx
import { useHover } from '@jutech-devs/hooks';

function HoverCard() {
  const { isHovered, ref } = useHover();
  
  return (
    <div ref={ref} style={{ backgroundColor: isHovered ? 'blue' : 'gray' }}>
      {isHovered ? 'Hovering!' : 'Hover me'}
    </div>
  );
}
```

## 💾 Storage & Persistence

### useLocalStorage
```tsx
import { useLocalStorage } from '@jutech-devs/hooks';

function Settings() {
  const [theme, setTheme] = useLocalStorage('theme', 'light');
  const [language, setLanguage] = useLocalStorage('lang', 'en');
  
  return (
    <div>
      <select value={theme} onChange={e => setTheme(e.target.value)}>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
      <select value={language} onChange={e => setLanguage(e.target.value)}>
        <option value="en">English</option>
        <option value="es">Spanish</option>
      </select>
    </div>
  );
}
```

### useSessionStorage
```tsx
import { useSessionStorage } from '@jutech-devs/hooks';

function FormDraft() {
  const [draft, setDraft] = useSessionStorage('formDraft', '');
  
  return (
    <textarea
      value={draft}
      onChange={e => setDraft(e.target.value)}
      placeholder="Your draft is saved in session storage"
    />
  );
}
```

### useDarkMode
```tsx
import { useDarkMode } from '@jutech-devs/hooks';

function App() {
  const { isDark, theme, toggleTheme, setTheme } = useDarkMode();
  
  return (
    <div className={isDark ? 'dark-theme' : 'light-theme'}>
      <button onClick={toggleTheme}>
        Switch to {isDark ? 'Light' : 'Dark'} Mode
      </button>
      <button onClick={() => setTheme('system')}>Use System Theme</button>
      <p>Current theme: {theme}</p>
    </div>
  );
}
```

## 🌐 Network & Data

### useFetch
```tsx
import { useFetch } from '@jutech-devs/hooks';

function UserList() {
  const { data, loading, error, refetch } = useFetch('/api/users', {
    cache: true,
    immediate: true
  });
  
  if (loading) return <div>Loading users...</div>;
  if (error) return <div>Error: {error}</div>;
  
  return (
    <div>
      <button onClick={refetch}>Refresh</button>
      {data?.map(user => <div key={user.id}>{user.name}</div>)}
    </div>
  );
}
```

### useAsync
```tsx
import { useAsync } from '@jutech-devs/hooks';

function DataProcessor() {
  const { data, loading, error, execute } = useAsync(async (input) => {
    const response = await fetch('/api/process', {
      method: 'POST',
      body: JSON.stringify(input)
    });
    return response.json();
  });
  
  return (
    <div>
      <button onClick={() => execute({ data: 'test' })} disabled={loading}>
        {loading ? 'Processing...' : 'Process Data'}
      </button>
      {error && <p>Error: {error}</p>}
      {data && <pre>{JSON.stringify(data, null, 2)}</pre>}
    </div>
  );
}
```

### useWebSocket
```tsx
import { useWebSocket } from '@jutech-devs/hooks';

function Chat() {
  const { sendMessage, lastMessage, isConnected } = useWebSocket('ws://localhost:8080');
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  
  useEffect(() => {
    if (lastMessage) {
      setMessages(prev => [...prev, lastMessage.data]);
    }
  }, [lastMessage]);
  
  const handleSend = () => {
    sendMessage(message);
    setMessage('');
  };
  
  return (
    <div>
      <div>Status: {isConnected ? 'Connected' : 'Disconnected'}</div>
      <div>
        {messages.map((msg, i) => <div key={i}>{msg}</div>)}
      </div>
      <input value={message} onChange={e => setMessage(e.target.value)} />
      <button onClick={handleSend} disabled={!isConnected}>Send</button>
    </div>
  );
}
```

### useWebRTC
```tsx
import { useWebRTC } from '@jutech-devs/hooks';

function VideoCall() {
  const { localStream, remoteStream, isConnected, startCall, endCall, createOffer } = useWebRTC();
  
  return (
    <div>
      <video ref={ref => ref && (ref.srcObject = localStream)} autoPlay muted />
      <video ref={ref => ref && (ref.srcObject = remoteStream)} autoPlay />
      <button onClick={() => startCall()}>Start Call</button>
      <button onClick={endCall}>End Call</button>
      <p>Status: {isConnected ? 'Connected' : 'Disconnected'}</p>
    </div>
  );
}
```

## 🎨 UI & Interactions

### useClickOutside
```tsx
import { useClickOutside } from '@jutech-devs/hooks';

function Dropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useClickOutside(() => setIsOpen(false));
  
  return (
    <div ref={ref}>
      <button onClick={() => setIsOpen(!isOpen)}>
        {isOpen ? 'Close' : 'Open'} Dropdown
      </button>
      {isOpen && (
        <div className="dropdown">
          <div>Option 1</div>
          <div>Option 2</div>
          <div>Option 3</div>
        </div>
      )}
    </div>
  );
}
```

### useWindowSize
```tsx
import { useWindowSize } from '@jutech-devs/hooks';

function ResponsiveGrid() {
  const { width, height } = useWindowSize();
  
  const columns = width > 1200 ? 4 : width > 768 ? 2 : 1;
  
  return (
    <div>
      <p>Window: {width} x {height}</p>
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: `repeat(${columns}, 1fr)`,
        gap: '1rem'
      }}>
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="grid-item">Item {i + 1}</div>
        ))}
      </div>
    </div>
  );
}
```

### useIntersectionObserver
```tsx
import { useIntersectionObserver } from '@jutech-devs/hooks';

function LazyImage({ src, alt }) {
  const [setNode, entry] = useIntersectionObserver({
    threshold: 0.1,
    freezeOnceVisible: true
  });
  
  return (
    <div ref={setNode} style={{ minHeight: '200px' }}>
      {entry?.isIntersecting ? (
        <img src={src} alt={alt} />
      ) : (
        <div>Loading...</div>
      )}
    </div>
  );
}
```

### useDrag
```tsx
import { useDrag } from '@jutech-devs/hooks';

function DraggableBox() {
  const { isDragging, position, dragRef } = useDrag();
  
  return (
    <div
      ref={dragRef}
      style={{
        position: 'absolute',
        left: position.x,
        top: position.y,
        width: 100,
        height: 100,
        backgroundColor: isDragging ? 'red' : 'blue',
        cursor: isDragging ? 'grabbing' : 'grab'
      }}
    >
      Drag me!
    </div>
  );
}
```

### useGesture
```tsx
import { useGesture } from '@jutech-devs/hooks';

function GestureArea() {
  const { gestureState, bind } = useGesture({
    onSwipe: (gesture) => console.log('Swiped:', gesture.direction),
    onPinch: (gesture) => console.log('Pinched:', gesture.scale),
    onTap: (point) => console.log('Tapped at:', point)
  });
  
  return (
    <div
      {...bind()}
      style={{
        width: 300,
        height: 300,
        border: '2px solid #ccc',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      {gestureState.isActive ? 'Gesture detected!' : 'Touch/drag here'}
    </div>
  );
}
```

### useSpring
```tsx
import { useSpring } from '@jutech-devs/hooks';

function AnimatedBox() {
  const { value, set } = useSpring(0);
  
  return (
    <div>
      <div
        style={{
          transform: `translateX(${value}px)`,
          width: 50,
          height: 50,
          backgroundColor: 'blue'
        }}
      />
      <button onClick={() => set(200)}>Move Right</button>
      <button onClick={() => set(0)}>Reset</button>
    </div>
  );
}
```

## 📱 Device & Hardware

### useIsMobile
```tsx
import { useIsMobile } from '@jutech-devs/hooks';

function ResponsiveNav() {
  const isMobile = useIsMobile();
  
  return (
    <nav>
      {isMobile ? (
        <button>☰ Menu</button>
      ) : (
        <ul>
          <li>Home</li>
          <li>About</li>
          <li>Contact</li>
        </ul>
      )}
    </nav>
  );
}
```

### useGeolocation
```tsx
import { useGeolocation } from '@jutech-devs/hooks';

function LocationTracker() {
  const { latitude, longitude, loading, error, getCurrentPosition } = useGeolocation({
    enableHighAccuracy: true,
    watch: true
  });
  
  if (loading) return <div>Getting location...</div>;
  if (error) return <div>Error: {error}</div>;
  
  return (
    <div>
      <p>Latitude: {latitude}</p>
      <p>Longitude: {longitude}</p>
      <button onClick={getCurrentPosition}>Refresh Location</button>
    </div>
  );
}
```

### useBattery
```tsx
import { useBattery } from '@jutech-devs/hooks';

function BatteryStatus() {
  const { level, charging, supported } = useBattery();
  
  if (!supported) return <div>Battery API not supported</div>;
  
  return (
    <div>
      <div>Battery: {Math.round(level * 100)}%</div>
      <div>{charging ? '🔌 Charging' : '🔋 On Battery'}</div>
      <div 
        style={{
          width: '200px',
          height: '20px',
          border: '1px solid #ccc',
          position: 'relative'
        }}
      >
        <div
          style={{
            width: `${level * 100}%`,
            height: '100%',
            backgroundColor: level > 0.2 ? 'green' : 'red'
          }}
        />
      </div>
    </div>
  );
}
```

### useNetworkState
```tsx
import { useNetworkState } from '@jutech-devs/hooks';

function NetworkIndicator() {
  const { online, effectiveType, downlink, rtt } = useNetworkState();
  
  return (
    <div>
      <div>{online ? '🟢 Online' : '🔴 Offline'}</div>
      {effectiveType && <div>Connection: {effectiveType}</div>}
      {downlink && <div>Speed: {downlink} Mbps</div>}
      {rtt && <div>Latency: {rtt}ms</div>}
    </div>
  );
}
```

### useCamera
```tsx
import { useCamera } from '@jutech-devs/hooks';

function CameraApp() {
  const { stream, startCamera, stopCamera, takePhoto, isStreaming } = useCamera();
  const videoRef = useRef();
  
  useEffect(() => {
    if (stream && videoRef.current) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);
  
  const handleTakePhoto = () => {
    const photoData = takePhoto();
    if (photoData) {
      // photoData is a base64 string
      console.log('Photo taken:', photoData);
    }
  };
  
  return (
    <div>
      <video ref={videoRef} autoPlay style={{ width: 300, height: 200 }} />
      <div>
        <button onClick={startCamera} disabled={isStreaming}>Start Camera</button>
        <button onClick={stopCamera} disabled={!isStreaming}>Stop Camera</button>
        <button onClick={handleTakePhoto} disabled={!isStreaming}>Take Photo</button>
      </div>
    </div>
  );
}
```

### usePermission
```tsx
import { usePermission } from '@jutech-devs/hooks';

function PermissionManager() {
  const camera = usePermission('camera');
  const microphone = usePermission('microphone');
  const location = usePermission('geolocation');
  
  return (
    <div>
      <div>
        Camera: {camera.state}
        {camera.state === 'prompt' && (
          <button onClick={camera.request}>Request Camera Access</button>
        )}
      </div>
      <div>
        Microphone: {microphone.state}
        {microphone.state === 'prompt' && (
          <button onClick={microphone.request}>Request Microphone Access</button>
        )}
      </div>
      <div>
        Location: {location.state}
        {location.state === 'prompt' && (
          <button onClick={location.request}>Request Location Access</button>
        )}
      </div>
    </div>
  );
}
```

## ⌨️ Input & Events

### useKeyboardShortcut
```tsx
import { useKeyboardShortcut } from '@jutech-devs/hooks';

function Editor() {
  const [content, setContent] = useState('');
  
  useKeyboardShortcut(['ctrl', 's'], () => {
    console.log('Save shortcut pressed!');
    // Save logic here
  });
  
  useKeyboardShortcut(['ctrl', 'z'], () => {
    console.log('Undo shortcut pressed!');
    // Undo logic here
  });
  
  useKeyboardShortcut(['ctrl', 'shift', 'p'], () => {
    console.log('Command palette opened!');
    // Command palette logic here
  });
  
  return (
    <div>
      <textarea
        value={content}
        onChange={e => setContent(e.target.value)}
        placeholder="Try Ctrl+S, Ctrl+Z, or Ctrl+Shift+P"
        style={{ width: 400, height: 200 }}
      />
      <p>Keyboard shortcuts are active!</p>
    </div>
  );
}
```

### useCopyToClipboard
```tsx
import { useCopyToClipboard } from '@jutech-devs/hooks';

function ShareButton({ url }) {
  const { isCopied, copyToClipboard } = useCopyToClipboard();
  
  return (
    <div>
      <input value={url} readOnly style={{ width: 300 }} />
      <button onClick={() => copyToClipboard(url)}>
        {isCopied ? '✅ Copied!' : '📋 Copy URL'}
      </button>
    </div>
  );
}
```

### useSpeechRecognition
```tsx
import { useSpeechRecognition } from '@jutech-devs/hooks';

function VoiceInput() {
  const { transcript, listening, start, stop, reset, supported } = useSpeechRecognition();
  
  if (!supported) {
    return <div>Speech recognition not supported in this browser</div>;
  }
  
  return (
    <div>
      <div>
        <button onClick={listening ? stop : start}>
          {listening ? '🛑 Stop' : '🎤 Start'} Listening
        </button>
        <button onClick={reset}>🗑️ Clear</button>
      </div>
      <div style={{ marginTop: 10 }}>
        Status: {listening ? 'Listening...' : 'Not listening'}
      </div>
      <div style={{ marginTop: 10, padding: 10, border: '1px solid #ccc' }}>
        Transcript: {transcript || 'Say something...'}
      </div>
    </div>
  );
}
```

### useIdle
```tsx
import { useIdle } from '@jutech-devs/hooks';

function IdleDetector() {
  const isIdle = useIdle({ timeout: 5000 }); // 5 seconds
  
  return (
    <div>
      <h2>Idle Detection Demo</h2>
      <p>Status: {isIdle ? '😴 Idle' : '👋 Active'}</p>
      <p>Move your mouse or press a key to stay active</p>
      {isIdle && (
        <div style={{ color: 'orange' }}>
          You've been idle for 5 seconds!
        </div>
      )}
    </div>
  );
}
```

### useScrollPosition
```tsx
import { useScrollPosition } from '@jutech-devs/hooks';

function ScrollIndicator() {
  const { y, direction } = useScrollPosition();
  
  return (
    <div style={{ position: 'fixed', top: 10, right: 10, background: 'white', padding: 10 }}>
      <div>Scroll Y: {y}px</div>
      <div>Direction: {direction || 'None'}</div>
      {direction === 'down' && <div>⬇️ Scrolling down</div>}
      {direction === 'up' && <div>⬆️ Scrolling up</div>}
    </div>
  );
}
```

## 📝 Forms & Validation

### useFormValidation
```tsx
import { useFormValidation } from '@jutech-devs/hooks';

const validationRules = {
  email: [
    (value) => !value ? 'Email is required' : null,
    (value) => !/\S+@\S+\.\S+/.test(value) ? 'Invalid email format' : null,
  ],
  password: [
    (value) => !value ? 'Password is required' : null,
    (value) => value.length < 8 ? 'Password must be at least 8 characters' : null,
  ],
  confirmPassword: [
    (value, values) => value !== values.password ? 'Passwords do not match' : null,
  ],
};

function RegistrationForm() {
  const { values, errors, isValid, setValue, validate } = useFormValidation(
    { email: '', password: '', confirmPassword: '' },
    validationRules
  );
  
  const handleSubmit = (e) => {
    e.preventDefault();
    if (validate()) {
      console.log('Form is valid:', values);
    }
  };
  
  return (
    <form onSubmit={handleSubmit}>
      <div>
        <input
          type="email"
          placeholder="Email"
          value={values.email}
          onChange={e => setValue('email', e.target.value)}
        />
        {errors.email && <span style={{ color: 'red' }}>{errors.email}</span>}
      </div>
      
      <div>
        <input
          type="password"
          placeholder="Password"
          value={values.password}
          onChange={e => setValue('password', e.target.value)}
        />
        {errors.password && <span style={{ color: 'red' }}>{errors.password}</span>}
      </div>
      
      <div>
        <input
          type="password"
          placeholder="Confirm Password"
          value={values.confirmPassword}
          onChange={e => setValue('confirmPassword', e.target.value)}
        />
        {errors.confirmPassword && <span style={{ color: 'red' }}>{errors.confirmPassword}</span>}
      </div>
      
      <button type="submit" disabled={!isValid}>
        Register
      </button>
    </form>
  );
}
```

### useFileUpload
```tsx
import { useFileUpload } from '@jutech-devs/hooks';

function FileUploader() {
  const { files, isDragging, upload, removeFile, getRootProps, getInputProps } = useFileUpload({
    maxSize: 5 * 1024 * 1024, // 5MB
    allowedTypes: ['image/jpeg', 'image/png', 'image/gif'],
    multiple: true
  });
  
  const handleUpload = () => {
    upload('/api/upload');
  };
  
  return (
    <div>
      <div
        {...getRootProps()}
        style={{
          border: '2px dashed #ccc',
          padding: 20,
          textAlign: 'center',
          backgroundColor: isDragging ? '#f0f0f0' : 'white'
        }}
      >
        <input {...getInputProps()} />
        <p>Drag & drop files here, or click to select</p>
      </div>
      
      <div>
        {files.map(file => (
          <div key={file.id} style={{ margin: '10px 0', padding: 10, border: '1px solid #ccc' }}>
            <div>{file.file.name}</div>
            <div>Status: {file.status}</div>
            {file.status === 'uploading' && <div>Progress: {file.progress}%</div>}
            {file.error && <div style={{ color: 'red' }}>Error: {file.error}</div>}
            <button onClick={() => removeFile(file.id)}>Remove</button>
          </div>
        ))}
      </div>
      
      {files.length > 0 && (
        <button onClick={handleUpload}>Upload Files</button>
      )}
    </div>
  );
}
```

## 🚀 Performance

### useVirtualList
```tsx
import { useVirtualList } from '@jutech-devs/hooks';

function VirtualizedList() {
  const items = Array.from({ length: 10000 }, (_, i) => `Item ${i + 1}`);
  
  const { virtualItems, totalHeight, scrollElementProps } = useVirtualList(items, {
    itemHeight: 50,
    containerHeight: 400,
    overscan: 5
  });
  
  return (
    <div {...scrollElementProps}>
      <div style={{ height: totalHeight, position: 'relative' }}>
        {virtualItems.map(({ index, start }) => (
          <div
            key={index}
            style={{
              position: 'absolute',
              top: start,
              height: 50,
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              padding: '0 10px',
              borderBottom: '1px solid #eee'
            }}
          >
            {items[index]}
          </div>
        ))}
      </div>
    </div>
  );
}
```

### useWorker
```tsx
import { useWorker } from '@jutech-devs/hooks';

// Heavy computation function
const heavyComputation = (data) => {
  let result = 0;
  for (let i = 0; i < data.iterations; i++) {
    result += Math.sqrt(i) * Math.sin(i);
  }
  return result;
};

function WorkerDemo() {
  const { data, loading, postMessage } = useWorker(heavyComputation);
  
  const handleCompute = () => {
    postMessage({ iterations: 10000000 });
  };
  
  return (
    <div>
      <button onClick={handleCompute} disabled={loading}>
        {loading ? 'Computing...' : 'Start Heavy Computation'}
      </button>
      {data && <div>Result: {data}</div>}
      <p>This computation runs in a Web Worker, so it won't block the UI!</p>
    </div>
  );
}
```

## 📱 Responsive Design

### useMediaQuery
```tsx
import { 
  useMediaQuery, 
  useIsSmall, 
  useIsTablet, 
  useIsDesktop,
  usePrefersDarkMode,
  usePrefersReducedMotion 
} from '@jutech-devs/hooks';

function ResponsiveComponent() {
  const isSmall = useIsSmall();
  const isTablet = useIsTablet();
  const isDesktop = useIsDesktop();
  const prefersDark = usePrefersDarkMode();
  const prefersReducedMotion = usePrefersReducedMotion();
  const isLandscape = useMediaQuery('(orientation: landscape)');
  
  return (
    <div>
      <h2>Device Information</h2>
      <p>Screen Size: {isSmall ? 'Small' : isTablet ? 'Tablet' : 'Desktop'}</p>
      <p>Orientation: {isLandscape ? 'Landscape' : 'Portrait'}</p>
      <p>Prefers Dark Mode: {prefersDark ? 'Yes' : 'No'}</p>
      <p>Prefers Reduced Motion: {prefersReducedMotion ? 'Yes' : 'No'}</p>
      
      <div style={{
        display: 'grid',
        gridTemplateColumns: isSmall ? '1fr' : isTablet ? '1fr 1fr' : '1fr 1fr 1fr',
        gap: '1rem'
      }}>
        <div>Column 1</div>
        <div>Column 2</div>
        <div>Column 3</div>
      </div>
    </div>
  );
}
```

## 🔔 Notifications

### useNotification
```tsx
import { useNotification } from '@jutech-devs/hooks';

function NotificationDemo() {
  const { permission, requestPermission, showNotification } = useNotification();
  
  const handleShowNotification = () => {
    showNotification({
      title: 'Hello!',
      body: 'This is a test notification',
      icon: '/icon.png',
      onClick: () => console.log('Notification clicked!'),
      onClose: () => console.log('Notification closed!')
    });
  };
  
  return (
    <div>
      <p>Permission: {permission}</p>
      {permission === 'default' && (
        <button onClick={requestPermission}>Request Permission</button>
      )}
      {permission === 'granted' && (
        <button onClick={handleShowNotification}>Show Notification</button>
      )}
      {permission === 'denied' && (
        <p>Notifications are blocked. Please enable them in browser settings.</p>
      )}
    </div>
  );
}
```

## 🧠 Advanced Patterns

### useStateMachine
```tsx
import { useStateMachine } from '@jutech-devs/hooks';

const trafficLightMachine = {
  id: 'trafficLight',
  initial: 'red',
  states: {
    red: {
      on: { NEXT: 'green' },
      entry: [(context) => console.log('Red light - Stop!')]
    },
    yellow: {
      on: { NEXT: 'red' },
      entry: [(context) => console.log('Yellow light - Caution!')]
    },
    green: {
      on: { NEXT: 'yellow' },
      entry: [(context) => console.log('Green light - Go!')]
    }
  }
};

function TrafficLight() {
  const { state, send, can } = useStateMachine(trafficLightMachine);
  
  const getColor = () => {
    switch (state) {
      case 'red': return '#ff0000';
      case 'yellow': return '#ffff00';
      case 'green': return '#00ff00';
      default: return '#cccccc';
    }
  };
  
  return (
    <div style={{ textAlign: 'center' }}>
      <div
        style={{
          width: 100,
          height: 100,
          borderRadius: '50%',
          backgroundColor: getColor(),
          margin: '20px auto',
          border: '3px solid #333'
        }}
      />
      <p>Current State: {state}</p>
      <button onClick={() => send('NEXT')} disabled={!can('NEXT')}>
        Next Light
      </button>
    </div>
  );
}
```

### useUndoRedo
```tsx
import { useUndoRedo } from '@jutech-devs/hooks';

function DrawingApp() {
  const { state, canUndo, canRedo, undo, redo, setState } = useUndoRedo([]);
  
  const addShape = (shape) => {
    setState(prev => [...prev, shape], `Add ${shape.type}`);
  };
  
  return (
    <div>
      <div>
        <button onClick={() => addShape({ type: 'circle', id: Date.now() })}>
          Add Circle
        </button>
        <button onClick={() => addShape({ type: 'square', id: Date.now() })}>
          Add Square
        </button>
        <button onClick={undo} disabled={!canUndo}>
          Undo
        </button>
        <button onClick={redo} disabled={!canRedo}>
          Redo
        </button>
      </div>
      
      <div style={{ border: '1px solid #ccc', minHeight: 200, padding: 10 }}>
        {state.map(shape => (
          <div key={shape.id}>
            {shape.type} (ID: {shape.id})
          </div>
        ))}
      </div>
    </div>
  );
}
```

### useObservable
```tsx
import { useObservable, createObservable } from '@jutech-devs/hooks';

function ObservableDemo() {
  const { value, next, observable } = useObservable(0);
  
  // Create derived observables
  const doubled = observable.map(x => x * 2);
  const filtered = observable.filter(x => x > 5);
  const debounced = observable.debounce(500);
  
  const { value: doubledValue } = useObservable();
  const { value: filteredValue } = useObservable();
  const { value: debouncedValue } = useObservable();
  
  useEffect(() => {
    const sub1 = doubled.subscribe(val => doubledValue.next?.(val));
    const sub2 = filtered.subscribe(val => filteredValue.next?.(val));
    const sub3 = debounced.subscribe(val => debouncedValue.next?.(val));
    
    return () => {
      sub1();
      sub2();
      sub3();
    };
  }, []);
  
  return (
    <div>
      <div>
        <button onClick={() => next(value + 1)}>Increment</button>
        <button onClick={() => next(value - 1)}>Decrement</button>
      </div>
      
      <div>
        <p>Original: {value}</p>
        <p>Doubled: {doubledValue}</p>
        <p>Filtered (>5): {filteredValue}</p>
        <p>Debounced: {debouncedValue}</p>
      </div>
    </div>
  );
}
```

### useP2P
```tsx
import { useP2P } from '@jutech-devs/hooks';

function P2PChat() {
  const { 
    peers, 
    networkId, 
    isHost, 
    messages, 
    createNetwork, 
    joinNetwork, 
    sendMessage, 
    disconnect 
  } = useP2P();
  
  const [message, setMessage] = useState('');
  const [targetNetworkId, setTargetNetworkId] = useState('');
  
  const handleCreateNetwork = () => {
    const id = createNetwork();
    console.log('Created network:', id);
  };
  
  const handleJoinNetwork = () => {
    if (targetNetworkId) {
      joinNetwork(targetNetworkId);
    }
  };
  
  const handleSendMessage = () => {
    if (message.trim()) {
      sendMessage(message);
      setMessage('');
    }
  };
  
  return (
    <div>
      <div>
        <button onClick={handleCreateNetwork}>Create Network</button>
        <input
          value={targetNetworkId}
          onChange={e => setTargetNetworkId(e.target.value)}
          placeholder="Network ID to join"
        />
        <button onClick={handleJoinNetwork}>Join Network</button>
        <button onClick={disconnect}>Disconnect</button>
      </div>
      
      {networkId && (
        <div>
          <p>Network ID: {networkId} (Share this with others)</p>
          <p>Role: {isHost ? 'Host' : 'Peer'}</p>
          <p>Connected Peers: {peers.size}</p>
        </div>
      )}
      
      <div style={{ height: 200, overflow: 'auto', border: '1px solid #ccc' }}>
        {messages.map((msg, i) => (
          <div key={i}>
            <strong>{msg.from}:</strong> {msg.data}
          </div>
        ))}
      </div>
      
      <div>
        <input
          value={message}
          onChange={e => setMessage(e.target.value)}
          onKeyPress={e => e.key === 'Enter' && handleSendMessage()}
          placeholder="Type a message..."
        />
        <button onClick={handleSendMessage}>Send</button>
      </div>
    </div>
  );
}
```

## 🤖 AI & Machine Learning

### useML
```tsx
import { useML } from '@jutech-devs/hooks';

function MLDemo() {
  const { createModel, trainModel, predict, isTraining, accuracy } = useML();
  
  const handleCreateModel = () => {
    createModel({
      inputSize: 2,
      hiddenLayers: [4, 4],
      outputSize: 1,
      learningRate: 0.01
    });
  };
  
  const handleTrain = async () => {
    // XOR training data
    const inputs = [[0, 0], [0, 1], [1, 0], [1, 1]];
    const outputs = [[0], [1], [1], [0]];
    
    await trainModel(inputs, outputs);
  };
  
  const handlePredict = async () => {
    const result = await predict([1, 0]);
    console.log('Prediction for [1, 0]:', result);
  };
  
  return (
    <div>
      <h3>Neural Network Demo (XOR Problem)</h3>
      <button onClick={handleCreateModel}>Create Model</button>
      <button onClick={handleTrain} disabled={isTraining}>
        {isTraining ? 'Training...' : 'Train Model'}
      </button>
      <button onClick={handlePredict}>Predict [1, 0]</button>
      {accuracy && <p>Accuracy: {(accuracy * 100).toFixed(2)}%</p>}
    </div>
  );
}
```

### useComputerVision
```tsx
import { useComputerVision } from '@jutech-devs/hooks';

function ComputerVisionDemo() {
  const { detectObjects, detectFaces, analyzeScene, isLoading } = useComputerVision();
  const [results, setResults] = useState(null);
  
  const handleImageUpload = async (event) => {
    const file = event.target.files[0];
    if (file) {
      const img = new Image();
      img.onload = async () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        
        const analysis = await analyzeScene(canvas);
        setResults(analysis);
      };
      img.src = URL.createObjectURL(file);
    }
  };
  
  return (
    <div>
      <h3>Computer Vision Demo</h3>
      <input type="file" accept="image/*" onChange={handleImageUpload} />
      
      {isLoading && <p>Analyzing image...</p>}
      
      {results && (
        <div>
          <h4>Analysis Results:</h4>
          <p>Objects detected: {results.objects.length}</p>
          <p>Faces detected: {results.faces.length}</p>
          <p>Dominant colors: {results.colors.join(', ')}</p>
          <p>Description: {results.description}</p>
          
          <h5>Objects:</h5>
          {results.objects.map((obj, i) => (
            <div key={i}>
              {obj.label} (confidence: {(obj.confidence * 100).toFixed(1)}%)
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
```

### useNLP
```tsx
import { useNLP } from '@jutech-devs/hooks';

function NLPDemo() {
  const { 
    analyzeSentiment, 
    extractKeywords, 
    summarizeText, 
    detectLanguage,
    extractEntities 
  } = useNLP();
  
  const [text, setText] = useState('');
  const [analysis, setAnalysis] = useState(null);
  
  const handleAnalyze = () => {
    if (text.trim()) {
      const sentiment = analyzeSentiment(text);
      const keywords = extractKeywords(text, 5);
      const summary = summarizeText(text);
      const language = detectLanguage(text);
      const entities = extractEntities(text);
      
      setAnalysis({
        sentiment,
        keywords,
        summary,
        language,
        entities
      });
    }
  };
  
  return (
    <div>
      <h3>Natural Language Processing Demo</h3>
      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder="Enter some text to analyze..."
        style={{ width: '100%', height: 100 }}
      />
      <button onClick={handleAnalyze}>Analyze Text</button>
      
      {analysis && (
        <div>
          <h4>Analysis Results:</h4>
          
          <div>
            <h5>Sentiment:</h5>
            <p>
              {analysis.sentiment.label} 
              (score: {analysis.sentiment.score.toFixed(2)}, 
              confidence: {(analysis.sentiment.confidence * 100).toFixed(1)}%)
            </p>
          </div>
          
          <div>
            <h5>Language:</h5>
            <p>
              {analysis.language.language} 
              (confidence: {(analysis.language.confidence * 100).toFixed(1)}%)
            </p>
          </div>
          
          <div>
            <h5>Keywords:</h5>
            {analysis.keywords.map((keyword, i) => (
              <span key={i} style={{ margin: '0 5px', padding: '2px 8px', background: '#f0f0f0' }}>
                {keyword.word}
              </span>
            ))}
          </div>
          
          <div>
            <h5>Entities:</h5>
            {analysis.entities.map((entity, i) => (
              <div key={i}>
                {entity.text} ({entity.label})
              </div>
            ))}
          </div>
          
          <div>
            <h5>Summary:</h5>
            <p>{analysis.summary.summary}</p>
            <p>Reading time: {analysis.summary.readingTime} minutes</p>
            <p>Complexity: {analysis.summary.complexity}</p>
          </div>
        </div>
      )}
    </div>
  );
}
```

### useRecommendationEngine
```tsx
import { useRecommendationEngine } from '@jutech-devs/hooks';

function RecommendationDemo() {
  const { 
    addRating, 
    addItemFeatures, 
    getRecommendations, 
    getSimilarItems,
    trainModel,
    isTraining 
  } = useRecommendationEngine();
  
  const [userId, setUserId] = useState('user1');
  const [recommendations, setRecommendations] = useState([]);
  
  useEffect(() => {
    // Add some sample data
    addItemFeatures({
      itemId: 'movie1',
      category: 'action',
      tags: ['superhero', 'adventure'],
      features: { action: 0.9, comedy: 0.1 },
      popularity: 0.8
    });
    
    addItemFeatures({
      itemId: 'movie2',
      category: 'comedy',
      tags: ['funny', 'romance'],
      features: { action: 0.1, comedy: 0.9 },
      popularity: 0.7
    });
    
    // Add some ratings
    addRating({ userId: 'user1', itemId: 'movie1', rating: 5 });
    addRating({ userId: 'user2', itemId: 'movie1', rating: 4 });
    addRating({ userId: 'user2', itemId: 'movie2', rating: 5 });
  }, []);
  
  const handleGetRecommendations = () => {
    const recs = getRecommendations(userId, 5);
    setRecommendations(recs);
  };
  
  const handleTrain = async () => {
    await trainModel();
    console.log('Model trained!');
  };
  
  return (
    <div>
      <h3>Recommendation Engine Demo</h3>
      
      <div>
        <input
          value={userId}
          onChange={e => setUserId(e.target.value)}
          placeholder="User ID"
        />
        <button onClick={handleGetRecommendations}>Get Recommendations</button>
        <button onClick={handleTrain} disabled={isTraining}>
          {isTraining ? 'Training...' : 'Train Model'}
        </button>
      </div>
      
      <div>
        <h4>Recommendations for {userId}:</h4>
        {recommendations.map((rec, i) => (
          <div key={i} style={{ margin: '10px 0', padding: 10, border: '1px solid #ccc' }}>
            <div>Item: {rec.itemId}</div>
            <div>Score: {rec.score.toFixed(2)}</div>
            <div>Reason: {rec.reason}</div>
            <div>Confidence: {(rec.confidence * 100).toFixed(1)}%</div>
          </div>
        ))}
      </div>
    </div>
  );
}
```

This comprehensive guide covers all 42 hooks with detailed, practical examples showing real-world usage patterns!