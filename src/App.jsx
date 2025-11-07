// App.jsx
import React, { useState, useEffect, useRef } from 'react';
import ChatbotIcon from './components/ChatbotIcon';
import ChatForm from './components/ChatForm';
import ChatMessage from './components/ChatMessage';

const App = () => {
  const [chatHistory, setChatHistory] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const chatBodyRef = useRef(null);

  useEffect(() => {
    if (!chatBodyRef.current) return;
    chatBodyRef.current.scrollTop = chatBodyRef.current.scrollHeight;
  }, [chatHistory]);

  // Function to get user's location
  const getUserLocation = () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by this browser.'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
        },
        (error) => {
          reject(error);
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 60000
        }
      );
    });
  };

  // Function to get city name from coordinates (Reverse Geocoding)
  const getCityFromCoordinates = async (latitude, longitude) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`
      );
      
      if (!response.ok) {
        throw new Error('Failed to fetch location data');
      }
      
      const data = await response.json();
      return data.address;
    } catch (error) {
      console.error('Error getting city:', error);
      return null;
    }
  };

  // Function to find nearby hospitals in India
  const findNearbyHospitals = async (latitude, longitude, cityName) => {
    try {
      // First try to get hospitals using the city name for better Indian results
      let query = `hospital in ${cityName || 'Indore'}, India`;
      
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=8&countrycodes=in`
      );
      
      if (!response.ok) {
        throw new Error('Failed to fetch hospital data');
      }
      
      let hospitals = await response.json();
      
      // If no results with city name, try broader search
      if (hospitals.length === 0) {
        const broaderResponse = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=hospital&lat=${latitude}&lon=${longitude}&radius=10000&limit=8&countrycodes=in`
        );
        
        if (broaderResponse.ok) {
          hospitals = await broaderResponse.json();
        }
      }
      
      // Calculate distances and format hospital data
      const formattedHospitals = hospitals.map(hospital => {
        const distance = calculateDistance(
          latitude,
          longitude,
          parseFloat(hospital.lat),
          parseFloat(hospital.lon)
        );
        
        return {
          ...hospital,
          distance: distance,
          name: hospital.display_name.split(',')[0] || 'Hospital'
        };
      });
      
      // Sort by distance
      return formattedHospitals.sort((a, b) => a.distance - b.distance);
      
    } catch (error) {
      console.error('Error finding hospitals:', error);
      return getDefaultIndoreHospitals();
    }
  };

  // Calculate distance between two coordinates using Haversine formula
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  // Default hospitals for Indore (fallback)
  const getDefaultIndoreHospitals = () => {
    return [
      {
        name: "CHL Hospitals",
        display_name: "CHL Hospitals, AB Road, Indore, Madhya Pradesh",
        distance: 2.5
      },
      {
        name: "Bombay Hospital",
        display_name: "Bombay Hospital, Scheme No 94, Indore, Madhya Pradesh",
        distance: 3.2
      },
      {
        name: "Sri Aurobindo Institute of Medical Sciences",
        display_name: "SAIMS, Indore-Ujjain Road, Indore, Madhya Pradesh",
        distance: 4.1
      },
      {
        name: "MY Hospital",
        display_name: "Maharaja Yashwantrao Hospital, Indore, Madhya Pradesh",
        distance: 1.8
      },
      {
        name: "Apollo Hospitals",
        display_name: "Apollo Hospitals, MR-10 Road, Indore, Madhya Pradesh",
        distance: 5.7
      }
    ];
  };

  // Emergency contacts for India
  const getEmergencyContacts = () => {
    return {
      police: '100',
      ambulance: '102',
      fire: '101',
      emergency: '112',
      womenHelpline: '1091',
      childHelpline: '1098',
      disasterManagement: '108'
    };
  };

  const generateBotResponse = async (history) => {
    const userMessage = history[history.length - 1]?.text?.toLowerCase() || '';
    
    // Check if user is asking for help, hospitals, or emergency contacts
    if (userMessage.includes('help') || 
        userMessage.includes('hospital') || 
        userMessage.includes('emergency') ||
        userMessage.includes('doctor') ||
        userMessage.includes('medical')) {
      
      try {
        // Get user's location
        const location = await getUserLocation();
        const address = await getCityFromCoordinates(location.latitude, location.longitude);
        const cityName = address?.city || address?.town || address?.county || 'your location';
        
        // Find nearby hospitals
        const hospitals = await findNearbyHospitals(location.latitude, location.longitude, cityName);
        
        // Get emergency contacts
        const emergencyContacts = getEmergencyContacts();
        
        let responseText = "🚑 **Emergency Help - India** 🚑\n\n";
        
        // Add location info
        responseText += `📍 **Your Location:** ${cityName}, India\n\n`;
        
        // Add emergency contacts
        responseText += "📞 **Emergency Contacts:**\n";
        responseText += `• Police: ${emergencyContacts.police}\n`;
        responseText += `• Ambulance: ${emergencyContacts.ambulance}\n`;
        responseText += `• Fire: ${emergencyContacts.fire}\n`;
        responseText += `• Emergency Helpline: ${emergencyContacts.emergency}\n`;
        responseText += `• Women Helpline: ${emergencyContacts.womenHelpline}\n`;
        responseText += `• Child Helpline: ${emergencyContacts.childHelpline}\n\n`;
        
        // Add nearby hospitals
        if (hospitals.length > 0) {
          responseText += "🏥 **Nearby Hospitals:**\n";
          hospitals.slice(0, 5).forEach((hospital, index) => {
            responseText += `\n${index + 1}. **${hospital.name}**\n`;
            responseText += `   📍 ${hospital.display_name.split(',').slice(0, 3).join(', ')}\n`;
            responseText += `   📏 ${hospital.distance.toFixed(1)}km away\n`;
          });
        } else {
          responseText += "🏥 **Nearby Hospitals:**\nUsing default Indore hospitals:\n";
          getDefaultIndoreHospitals().forEach((hospital, index) => {
            responseText += `\n${index + 1}. **${hospital.name}**\n`;
            responseText += `   📍 ${hospital.display_name}\n`;
            responseText += `   📏 ${hospital.distance}km away\n`;
          });
        }
        
        responseText += "\n\n⚠️ **Important:** In case of serious emergency, please call the numbers above immediately!";
        
        setChatHistory((prev) => [
          ...prev.filter(chat => chat.text !== "Thinking..."),
          { role: 'assistant', text: responseText }
        ]);
        return;
        
      } catch (error) {
        console.error('Error getting location or hospitals:', error);
        
        let errorResponse = "🚑 **Emergency Help - India** 🚑\n\n";
        
        // Provide emergency contacts even if location fails
        const emergencyContacts = getEmergencyContacts();
        errorResponse += "📞 **Emergency Contacts:**\n";
        errorResponse += `• Police: ${emergencyContacts.police}\n`;
        errorResponse += `• Ambulance: ${emergencyContacts.ambulance}\n`;
        errorResponse += `• Fire: ${emergencyContacts.fire}\n`;
        errorResponse += `• Emergency Helpline: ${emergencyContacts.emergency}\n`;
        errorResponse += `• Women Helpline: ${emergencyContacts.womenHelpline}\n`;
        errorResponse += `• Child Helpline: ${emergencyContacts.childHelpline}\n\n`;
        
        // Show default Indore hospitals
        errorResponse += "🏥 **Major Hospitals in Indore:**\n";
        getDefaultIndoreHospitals().forEach((hospital, index) => {
          errorResponse += `\n${index + 1}. **${hospital.name}**\n`;
          errorResponse += `   📍 ${hospital.display_name}\n`;
        });
        
        errorResponse += "\n\n📍 **To get exact distances, please allow location access.**";
        errorResponse += "\n⚠️ **In serious emergency, call the numbers above immediately!**";
        
        setChatHistory((prev) => [
          ...prev.filter(chat => chat.text !== "Thinking..."),
          { role: 'assistant', text: errorResponse }
        ]);
        return;
      }
    }

    // Regular AI response for other messages
    const cleanHistory = history.filter((m) => m.role !== 'model');
    const formattedMessages = cleanHistory.map(({ role, text }) => ({
      role: role === 'model' ? 'assistant' : role,
      content: text,
    }));

    const requestOptions = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${import.meta.env.VITE_HF_KEY}`,
      },
      body: JSON.stringify({
        messages: formattedMessages,
        model: 'Qwen/Qwen3-Next-80B-A3B-Instruct:novita',
        stream: false,
      }),
    };

    try {
      const response = await fetch(import.meta.env.VITE_API_URL, requestOptions);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message || 'Something went wrong!');

      if (data.choices?.[0]?.message) {
        setChatHistory((prev) => [
          ...prev.filter(chat => chat.text !== "Thinking..."),
          { role: 'assistant', text: data.choices[0].message.content },
        ]);
      }
    } catch (error) {
      console.error('Error fetching bot response:', error);
      setChatHistory((prev) => [
        ...prev.filter(chat => chat.text !== "Thinking..."),
        { role: 'assistant', text: 'Sorry, I\'m having trouble connecting right now. Please try again later.' },
      ]);
    }
  };

  return (
    <>
      <button className="chat-toggle" onClick={() => setIsOpen((v) => !v)}>
         <ChatbotIcon />
      </button>

      {isOpen && (
        <div className="chatbot-popup">
          <div className="chat-header">
            <div className="header-info">
              <ChatbotIcon />
              <h2 className="logo-text">Emergency ChatBot</h2>
            </div>
            <button className="material-symbols-outlined" onClick={() => setIsOpen(false)}>
              keyboard_arrow_down
            </button>
          </div>

          <div className="chat-body" ref={chatBodyRef}>
            <div className="message bot-message">
              <ChatbotIcon />
              <p className="message-text">
                🚑 **Emergency Help Available** 🚑<br /><br />
                Hey there! I'm here to help. If you need:<br />
                • 🏥 Nearby hospitals in India<br />
                • 📞 Emergency contacts<br />
                • 🚑 Medical assistance<br /><br />
                Just type "help", "hospital", or "emergency" and I'll provide immediate assistance with accurate locations and emergency numbers.
              </p>
            </div>

            {chatHistory.map((chat, index) => (
              <ChatMessage key={index} chat={chat} />
            ))}
          </div>

          <div className="chat-footer">
            <ChatForm
              chatHistory={chatHistory}
              setChatHistory={setChatHistory}
              generateBotResponse={generateBotResponse}
            />
          </div>
        </div>
      )}
    </>
  );
};

export default App;