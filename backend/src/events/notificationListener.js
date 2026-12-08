import parcelEvents from './parcelEvents.js';

export function registerNotificationListener() {
  parcelEvents.on('parcelBooked', ({ trackingId, destinationCity, email }) => {
    void (async () => {
      try {
        console.log(`NOTIFY START ${new Date().toISOString()} ${trackingId} ${email} -> ${destinationCity}`);
        await new Promise(resolve => setTimeout(resolve, 2000));
        console.log(`NOTIFY DONE ${new Date().toISOString()} ${trackingId}`);
      } catch (error) {
        console.error('Notification failed:', error);
      }
    })();
  });
}
