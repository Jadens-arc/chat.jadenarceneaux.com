import { useEffect, useState, useRef } from "react";
import api from '@/lib/api';
import ChannelViewMessageInput from "./ChannelViewMessageInput";
import ChannelViewMessageList from "./ChannelViewMessageList";
import { socket } from '@/lib/socket';
import { importKey } from "@/helpers/crypto";
const subtle = window.crypto.subtle;
const encoder = new TextEncoder();


function ChannelView({ currentChannel }) {
  let [channelDetails, setChannelDetails] = useState({});
  let [messages, setMessages] = useState([]);
  const messageListRef = useRef(null);

  useEffect(() => {
    if (currentChannel.id) {
      console.log("Fetching channel details for ID:", currentChannel.id);
      api.get(`/channels/${currentChannel.id}`)
        .then(response => {
          console.log("Fetched channel details:", response.data);

          // After fetching channel details, we get the encrypted channel key.
          const { encryptedKey } = response.data.channel;

          // In a real implementation, you would now use the user's private key
          // to decrypt this channel key. The private key should be securely
          // stored after login.
          // const channelKey = await decryptChannelKey(encryptedKey);

          setChannelDetails(response.data.channel);
          api.get(`/channels/${currentChannel.id}/messages`)
            .then(response => {
              console.log("Fetched messages details:", response.data);

              // Once you have the decrypted channel key, you can decrypt messages.
              const decryptedMessages = response.data.messages.map(message => {
                // Placeholder for decryption logic.
                // const decryptedContent = await decryptMessage(message.content, channelKey);
                return {
                  ...message,
                  // content: decryptedContent,
                };
              });

              setMessages(response.data.messages); // Using original messages for now
            })
            .catch(error => {
              console.error("Error fetching channel messages:", error);
            });
        })
        .catch(error => {
          console.error("Error fetching channel details:", error);
        });
    }
  }, [currentChannel.id]);  

  let containerStyle = {
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    height: "100%",
  };

  const sendMessage = (messageContent) => {
    if (currentChannel.id) {
      console.log("Sending message to channel:", currentChannel.id);
      console.log("Message content:", messageContent);
      encryptMessage(messageContent).then(encryptedMessage => {
        console.log("Encrypted message: ", encryptedMessage);
        socket.emit('message', {
          content: encryptedMessage,
          channelId: currentChannel.id,
          token: localStorage.getItem('token'),
        });
        messageListRef.current.scrollTop = messageListRef.current.scrollHeight;
      });
    } else {
      console.error("No channel selected to send message.");
    }
  };

  useEffect(() => {
    if (currentChannel.id) {
      console.log("Joining channel:", currentChannel.id);
      socket.emit('joinChannel', { channelId: currentChannel.id });
      socket.on('message', (message) => {
        setMessages(prevMessages => [...prevMessages, message]);
        console.log("New message received:", message);
      });
      return () => {
        socket.off('message');
      };
    }
  }, [currentChannel]);

  return (
    <div style={containerStyle}>
      {currentChannel.id ? (
        <>  
          <ChannelViewMessageList messageListRef={messageListRef} messages={messages} channelDetails={channelDetails}/>
          <ChannelViewMessageInput sendMessage={sendMessage}/>
        </>
      ) : (
        <p>No channel selected</p>
      )}
    </div>
  );
}

export default ChannelView;