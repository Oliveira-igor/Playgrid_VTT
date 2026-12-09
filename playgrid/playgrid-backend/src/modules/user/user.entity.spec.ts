import mongoose from 'mongoose';
import { User, UserSchema } from './user.entity';

describe('UserSchema', () => {
  it('omits the password when serializing a user', () => {
    const model = new mongoose.Mongoose().model(User.name, UserSchema);
    const user = new model({
      username: 'player',
      password: 'hashed-password',
    });

    expect(user.toJSON()).toEqual(
      expect.objectContaining({ id: expect.any(String) }),
    );
    expect(user.toJSON()).not.toHaveProperty('password');
  });
});
