import jwt from 'jsonwebtoken'

function getjwtSecret(){
    const secret = process.env.JWT_SECRET;
    console.log(secret)
    if(!secret){
        throw new Error("jwt secret is missing")
    }
    return secret;
}

export function generateAccesToken(userId: number): string {

    return jwt.sign(
        { userId },
        getjwtSecret(),
        {
            expiresIn: '15m',
            algorithm: "HS256"
        }
    )

}

export function verifyAccessToken(token: string){
    return jwt.verify(token, 
        getjwtSecret(),
        {
            algorithms: ['HS256']
        }
    )
}