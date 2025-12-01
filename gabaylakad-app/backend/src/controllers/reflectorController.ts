import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import pool from '../../db/db';
import { ResultSetHeader } from 'mysql2';

// TODO: integrate with IoT device data stream

export const getAllReflectors = async (req: AuthRequest, res: Response) => {
    console.log(`[REFLECTOR] getAllReflectors called by user: ${req.user?.userId}`);
    try {
        const userId = req.user?.userId;
           if (!userId) {
              console.error('[REFLECTOR] getAllReflectors: Missing userId in request');
              return res.status(401).json({ message: 'Unauthorized: No userId in token' });
           }
        const [rows] = await pool.query('SELECT * FROM reflector WHERE user_id = ?', [userId]);
           res.json(rows);
    } catch (error) {
           console.error('[REFLECTOR] getAllReflectors: Database error', error);
           res.status(500).json({ message: 'Database error', error: error instanceof Error ? error.message : error });
    }
};

export const getReflectorById = async (req: AuthRequest, res: Response) => {
    console.log(`[REFLECTOR] getReflectorById called by user: ${req.user?.userId}, reflectorId: ${req.params.id}`);
    try {
        const userId = req.user?.userId;
        if (!userId) return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const [rows] = await pool.query('SELECT * FROM reflector WHERE reflector_id = ? AND user_id = ?', [id, userId]);
        const reflectors = rows as any[];
        if (reflectors.length === 0) return res.status(404).json({ message: 'Reflector not found' });
        res.json(reflectors[0]);
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

export const createReflector = async (req: AuthRequest, res: Response) => {
    console.log(`[REFLECTOR] createReflector called by user: ${req.user?.userId}`);
    try {
        const userId = req.user?.userId;
        if (!userId) return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const reflector = { ...req.body, user_id: userId };
        const [result] = await pool.query('INSERT INTO reflector SET ?', [reflector]);
        const insertResult = result as ResultSetHeader;
        res.status(201).json({ reflector_id: insertResult.insertId, ...reflector });
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

export const updateReflector = async (req: AuthRequest, res: Response) => {
    console.log(`[REFLECTOR] updateReflector called by user: ${req.user?.userId}, reflectorId: ${req.params.id}`);
    try {
        const userId = req.user?.userId;
        if (!userId) return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const reflector = req.body;
        const [result] = await pool.query('UPDATE reflector SET ? WHERE reflector_id = ? AND user_id = ?', [reflector, id, userId]);
        const updateResult = result as ResultSetHeader;
        if (updateResult.affectedRows === 0) return res.status(404).json({ message: 'Reflector not found' });
        res.json({ reflector_id: id, ...reflector });
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

export const deleteReflector = async (req: AuthRequest, res: Response) => {
    console.log(`[REFLECTOR] deleteReflector called by user: ${req.user?.userId}, reflectorId: ${req.params.id}`);
    try {
        const userId = req.user?.userId;
        if (!userId) return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const [result] = await pool.query('DELETE FROM reflector WHERE reflector_id = ? AND user_id = ?', [id, userId]);
        const deleteResult = result as ResultSetHeader;
        if (deleteResult.affectedRows === 0) return res.status(404).json({ message: 'Reflector not found' });
        res.json({ message: 'Reflector deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};
