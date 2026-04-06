import { HttpStatus, Injectable } from '@nestjs/common';
import { Payload, RpcException } from '@nestjs/microservices';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from 'src/prisma.service';
import { LoginUserDto, RegisterUserDto } from './dto';
import { bcryptAdapter } from 'src/config';
import { JwtPayload } from './interfaces/jwt-payload.interface';

@Injectable()
export class AuthService {
    constructor(
        private prisma: PrismaService,
        private jwtService: JwtService
    ) { }

    async signJwt(payload: JwtPayload) {
        return this.jwtService.sign(payload);
    }

    async registerUser(registerUserDto: RegisterUserDto) {
        const { name, email, password } = registerUserDto;

        try {
            const userExists = await this.prisma.user.findUnique({
                where: {
                    email: email,
                }
            });

            if (userExists) {
                throw new RpcException({
                    status: 'error',
                    message: `User with email ${email} already exists`,
                    statusCode: HttpStatus.BAD_REQUEST,
                });
            }

            const user = await this.prisma.user.create({
                data: {
                    email: email,
                    password: bcryptAdapter.hash(password),
                    name: name
                }
            });

            const { password: __, ...userData } = user;
            const token = await this.signJwt(userData);

            return {
                user: userData,
                token: token
            }
        } catch (error) {
            if (error instanceof RpcException) throw error;
            
            console.log(`Error while creating an user: ${error}`);
            throw new RpcException({
                status: 'error',
                message: `Error while creating an user, try again`,
                statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
            });
        }
    }

    async loginUser(loginUserDto: LoginUserDto) {
        const { email, password } = loginUserDto;

        try {
            const user = await this.prisma.user.findUnique({
                where: {
                    email: email,
                }
            });

            if (!user) {
                throw new RpcException({
                    status: 'error',
                    message: `Incorrect email and password`,
                    statusCode: HttpStatus.BAD_REQUEST,
                });
            }

            const isPasswordValid = bcryptAdapter.compare(password, user.password);
            if (!isPasswordValid) {
                throw new RpcException({
                    status: 'error',
                    message: `Incorrect email and password`,
                    statusCode: HttpStatus.BAD_REQUEST,
                });
            }

            const { password: __, ...userData } = user;
            const token = await this.signJwt(userData);
            
            return {
                user: userData,
                token: token
            }
        } catch (error) {
            if (error instanceof RpcException) throw error;

            console.log(`Error while trying to login an user: ${error}`);
            throw new RpcException({
                status: 'error',
                message: `Error while trying to login an user, try again`,
                statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
            });
        }
    }

    async verifyToken(token: string) {
        try {
            const { iat, exp, ...user } = this.jwtService.verify(token);

            return {
                user: user,
                token: await this.signJwt(user)
            }
        } catch (error) {
            throw new RpcException({
                status: 'error',
                message: `Invalid token`,
                statusCode: HttpStatus.UNAUTHORIZED,
            });
        }
    }
}
