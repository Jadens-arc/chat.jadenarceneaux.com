import express from 'express';
import db from '../models/index.js';
import { userFromRequest } from '../authHelper.js';

const router = express.Router();
const { User, Channel, UserChannel, Message } = db;

router.get('/', async (req, res) => {
  userFromRequest(req)
    .then(user => {
      const { username } = req.query;
      const options = {
        attributes: ['id', 'username', 'publicKey']
      };
      if (username) {
        options.where = { username };
      }
      User.findAll(options).then(users => { res.json(users) });
    })
    .catch(error => {
      res.status(401).json(error);
    });
});

router.get('/:id', async (req, res) => {
  let user = await userFromRequest(req);
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  const userId = req.params.id;
  try {
    const user = await User.findByPk(userId, {
    });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    return res.json({
      user: {
        id: user.id,
        username: user.username,
        publicKey: user.publicKey,
      }
    });
  } catch (error) {
    console.error("Error fetching user details:", error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;