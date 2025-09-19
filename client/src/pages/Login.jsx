import { Link, Navigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider"; 
import api from '@/lib/api';
import { useAlert } from "@/components/alerts/AlertProvider";
import { deriveAESKey, decryptPrivateKey, base64ToBuffer, bufferToBase64 } from "@/helpers/crypto";

function Login() {
  let [formData, setFormData] = useState({});
  let [redirect, setRedirect] = useState(false); // redirect state
  let { setToken } = useAuth();
  let { addAlert } = useAlert();

  const handleSubmit = async (event) => {
    event.preventDefault();
    api.post("/auth/login", formData)
      .then(async response => {
        let data = response.data;

        const { encryptedPrivateKey, salt, iv } = data;
        const password = formData.password;

        const saltBuffer = base64ToBuffer(salt);
        const ivBuffer = base64ToBuffer(iv);
        const encryptedPrivateKeyBuffer = base64ToBuffer(encryptedPrivateKey);

        const aesKey = await deriveAESKey(password, saltBuffer);
        const privateKey = await decryptPrivateKey(encryptedPrivateKeyBuffer, aesKey, ivBuffer);

        const pkcs8 = await window.crypto.subtle.exportKey("pkcs8", privateKey);
        sessionStorage.setItem('privateKey', btoa(String.fromCharCode(...new Uint8Array(pkcs8))));
        
        setToken(data.token);
        setRedirect(true);
        addAlert("success", "Logged In!");
      })
      .catch(error => {
        addAlert("danger", "Login failed: " + error);
      })
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  }

  if (redirect) {
    return <Navigate to="/" replace={true} />;
  }

  return (
    <>
      <div className="login-container">
        <h2>Log In</h2>
        <form onSubmit={handleSubmit}>
          <label htmlFor="username">Username:</label>
          <input value={formData.username} onChange={handleChange} type="text" id="username" name="username" required />
          <label htmlFor="password">Password:</label>
          <input value={formData.password} onChange={handleChange} type="password" id="password" name="password" required />
          <div>
            <button type="submit">Login</button>
          </div>
        </form>
        <p>Don't have an account? <Link to="/signup">Sign up</Link></p>
      </div>
    </>
  );
}

export default Login;