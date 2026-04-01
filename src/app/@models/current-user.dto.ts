// {
//   "sub": "root",
//   "iss": "MyWiraApp",
//   "iat": 1749833555,
//   "exp": 1749919955,
//   "id": 22,
//   "username": "root",
//   "fullName": "Super Mario",
//   "roles": [
//     "ROLE_ADMIN"
//   ]
// }

export class CurrentUserDto {
  id: number;
  uuid: string;
  username: string;
  fullName: string;
  lastLoginDate: Date | null;
  roles: string[];
}
