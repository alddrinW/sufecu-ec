import QRCode from 'qrcode';
// @ts-ignore
import { GmailEmailService } from '../services/emailService.js';

const emailService = new GmailEmailService();

export const sendVotingReceipt = async (toEmail: string, txHash: string, electionTitle: string, idNumber: string, fullName: string, address: string) => {
    try {
        const etherscanUrl = `https://amoy.polygonscan.com/tx/${txHash}`;
        
        // Generate QR code as base64 image
        const qrCodeDataUrl = await QRCode.toDataURL(etherscanUrl, {
            color: {
                dark: '#006533', // UIDE Green
                light: '#ffffff'
            },
            width: 300
        });

        const mailOptions = {
            to: toEmail,
            subject: 'Tu Certificado de Votación Registrado en Blockchain',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #eaeaea; border-radius: 12px; overflow: hidden;">
                    <div style="background-color: #006533; color: white; padding: 20px; text-align: center;">
                        <h2 style="margin: 0;">Certificado de Votación</h2>
                        <p style="margin: 5px 0 0 0; font-size: 14px;">Elecciones UIDE 2026</p>
                    </div>
                    
                    <div style="padding: 30px; background-color: #ffffff;">
                        <p style="font-size: 16px; color: #333;">Hola <strong>${fullName || 'Votante'}</strong>,</p>
                        <p style="font-size: 14px; color: #555;">Cédula: ${idNumber}</p>
                        <p style="font-size: 16px; color: #333; line-height: 1.5;">
                            Confirmamos que tu voto para la elección <strong>"${electionTitle}"</strong> ha sido registrado exitosamente y almacenado de forma inmutable en la red blockchain.
                        </p>
                        
                        <div style="background-color: #f9f9f9; padding: 20px; border-radius: 8px; margin: 25px 0; text-align: center; border: 1px dashed #ccc;">
                            <h3 style="margin-top: 0; color: #E3000F;">Comprobante Criptográfico</h3>
                            <p style="font-size: 12px; color: #666; word-break: break-all;">Tx Hash: ${txHash}</p>
                            <p style="font-size: 10px; color: #999; word-break: break-all; margin-top: 5px;">Hash de la persona: ${address}</p>
                            
                            <img src="${qrCodeDataUrl}" alt="Código QR del Voto" style="margin-top: 15px; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.1);" />
                            
                            <p style="font-size: 14px; margin-bottom: 0;">
                                <a href="${etherscanUrl}" target="_blank" style="color: #006533; text-decoration: none; font-weight: bold;">
                                    Verificar en el Explorador de Bloques
                                </a>
                            </p>
                        </div>
                        
                        <p style="font-size: 14px; color: #888; text-align: center; margin-top: 30px;">
                            Este es un recibo automático. Por favor, no respondas a este correo.
                        </p>
                    </div>
                </div>
            `
        };

        const result = await emailService.sendEmail(mailOptions);
        if (result.success) {
            console.log(`Receipt sent successfully to ${toEmail}`);
        } else {
            console.error('Failed to send email:', result.error);
        }
    } catch (error) {
        console.error('Error sending email receipt:', error);
        throw error;
    }
};
