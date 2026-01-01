# Advanced Hook Examples

## Performance Hooks

### useVirtualList
```tsx
import { useVirtualList } from '@yourorg/react-hooks-collection';

function VirtualizedList({ items }) {
  const { virtualItems, totalHeight, scrollElementProps } = useVirtualList(items, {
    itemHeight: 50,
    containerHeight: 400,
    overscan: 5,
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

## Interaction Hooks

### useDrag
```tsx
import { useDrag } from '@yourorg/react-hooks-collection';

function DraggableCard() {
  const { isDragging, position, dragRef } = useDrag();

  return (
    <div
      ref={dragRef}
      style={{
        transform: `translate(${position.x}px, ${position.y}px)`,
        cursor: isDragging ? 'grabbing' : 'grab',
        opacity: isDragging ? 0.8 : 1,
      }}
    >
      Drag me around!
    </div>
  );
}
```

## Device & System Hooks

### useGeolocation
```tsx
import { useGeolocation } from '@yourorg/react-hooks-collection';

function LocationTracker() {
  const { latitude, longitude, loading, error, getCurrentPosition } = useGeolocation({
    enableHighAccuracy: true,
    watch: true,
  });

  if (loading) return <div>Getting location...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div>
      <p>Lat: {latitude}, Lng: {longitude}</p>
      <button onClick={getCurrentPosition}>Refresh Location</button>
    </div>
  );
}
```

### useBattery
```tsx
import { useBattery } from '@yourorg/react-hooks-collection';

function BatteryIndicator() {
  const { level, charging, supported } = useBattery();

  if (!supported) return <div>Battery API not supported</div>;

  return (
    <div>
      <div>Battery: {Math.round(level * 100)}%</div>
      <div>{charging ? '🔌 Charging' : '🔋 On Battery'}</div>
    </div>
  );
}
```

### useNetworkState
```tsx
import { useNetworkState } from '@yourorg/react-hooks-collection';

function NetworkIndicator() {
  const { online, effectiveType, downlink } = useNetworkState();

  return (
    <div>
      <div>{online ? '🟢 Online' : '🔴 Offline'}</div>
      {effectiveType && <div>Connection: {effectiveType}</div>}
      {downlink && <div>Speed: {downlink} Mbps</div>}
    </div>
  );
}
```

## Voice & Media Hooks

### useSpeechRecognition
```tsx
import { useSpeechRecognition } from '@yourorg/react-hooks-collection';

function VoiceInput() {
  const { transcript, listening, start, stop, reset, supported } = useSpeechRecognition();

  if (!supported) return <div>Speech recognition not supported</div>;

  return (
    <div>
      <button onClick={listening ? stop : start}>
        {listening ? 'Stop' : 'Start'} Listening
      </button>
      <button onClick={reset}>Reset</button>
      <p>Transcript: {transcript}</p>
    </div>
  );
}
```

## Responsive Design Hooks

### useMediaQuery & Breakpoint Hooks
```tsx
import { 
  useMediaQuery, 
  useIsSmall, 
  useIsTablet, 
  usePrefersDarkMode 
} from '@yourorg/react-hooks-collection';

function ResponsiveComponent() {
  const isSmall = useIsSmall();
  const isTablet = useIsTablet();
  const prefersDark = usePrefersDarkMode();
  const isLandscape = useMediaQuery('(orientation: landscape)');

  return (
    <div>
      <p>Screen: {isSmall ? 'Small' : isTablet ? 'Tablet' : 'Desktop'}</p>
      <p>Orientation: {isLandscape ? 'Landscape' : 'Portrait'}</p>
      <p>Theme Preference: {prefersDark ? 'Dark' : 'Light'}</p>
    </div>
  );
}
```

## User Activity Hooks

### useIdle
```tsx
import { useIdle } from '@yourorg/react-hooks-collection';

function IdleDetector() {
  const isIdle = useIdle({ timeout: 30000 }); // 30 seconds

  return (
    <div>
      User is {isIdle ? 'idle' : 'active'}
      {isIdle && <div>💤 You've been idle for 30 seconds</div>}
    </div>
  );
}
```

### useScrollPosition
```tsx
import { useScrollPosition } from '@yourorg/react-hooks-collection';

function ScrollIndicator() {
  const { y, direction } = useScrollPosition();

  return (
    <div style={{ position: 'fixed', top: 10, right: 10 }}>
      <div>Scroll Y: {y}px</div>
      <div>Direction: {direction || 'None'}</div>
      {direction === 'down' && <div>⬇️ Scrolling down</div>}
      {direction === 'up' && <div>⬆️ Scrolling up</div>}
    </div>
  );
}
```

## Permission Hooks

### usePermission
```tsx
import { usePermission } from '@yourorg/react-hooks-collection';

function PermissionManager() {
  const camera = usePermission('camera');
  const location = usePermission('geolocation');
  const notifications = usePermission('notifications');

  return (
    <div>
      <div>
        Camera: {camera.state}
        {camera.state === 'prompt' && (
          <button onClick={camera.request}>Request Camera</button>
        )}
      </div>
      
      <div>
        Location: {location.state}
        {location.state === 'prompt' && (
          <button onClick={location.request}>Request Location</button>
        )}
      </div>
      
      <div>
        Notifications: {notifications.state}
        {notifications.state === 'prompt' && (
          <button onClick={notifications.request}>Request Notifications</button>
        )}
      </div>
    </div>
  );
}
```