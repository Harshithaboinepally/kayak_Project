"""
Kayak AI Recommendation Service
Multi-agent travel concierge with FastAPI, Kafka, and WebSockets
"""

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import logging
from typing import Dict, Set

from api import chat, bundles, websocket
from services.kafka_service import KafkaService
from utils.logger import setup_logger

# Setup logging
logger = setup_logger(__name__)

# WebSocket connection manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, Set[WebSocket]] = {}
    
    async def connect(self, websocket: WebSocket, user_id: str):
        await websocket.accept()
        if user_id not in self.active_connections:
            self.active_connections[user_id] = set()
        self.active_connections[user_id].add(websocket)
        logger.info(f"WebSocket connected: {user_id}")
    
    def disconnect(self, websocket: WebSocket, user_id: str):
        if user_id in self.active_connections:
            self.active_connections[user_id].discard(websocket)
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]
        logger.info(f"WebSocket disconnected: {user_id}")
    
    async def send_personal_message(self, message: dict, user_id: str):
        if user_id in self.active_connections:
            for connection in self.active_connections[user_id]:
                try:
                    await connection.send_json(message)
                except Exception as e:
                    logger.error(f"Error sending message to {user_id}: {e}")
    
    async def broadcast(self, message: dict):
        for user_connections in self.active_connections.values():
            for connection in user_connections:
                try:
                    await connection.send_json(message)
                except Exception as e:
                    logger.error(f"Error broadcasting message: {e}")

manager = ConnectionManager()

# Lifespan context manager
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("Starting AI Recommendation Service...")
    
    # Initialize Kafka service
    kafka_service = KafkaService()
    await kafka_service.start()
    app.state.kafka = kafka_service
    app.state.connection_manager = manager
    
    logger.info("AI Service started successfully")
    
    yield
    
    # Shutdown
    logger.info("Shutting down AI Service...")
    await kafka_service.stop()
    logger.info("AI Service stopped")

# Create FastAPI app
app = FastAPI(
    title="Kayak AI Recommendation Service",
    description="Multi-agent travel concierge with real-time deal detection",
    version="1.0.0",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(chat.router, prefix="/api", tags=["chat"])
app.include_router(bundles.router, prefix="/api", tags=["bundles"])

# Health check
@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "ai-recommendation",
        "version": "1.0.0"
    }

# WebSocket endpoint for real-time events
@app.websocket("/ws/events")
async def websocket_events(websocket: WebSocket, user_id: str):
    await manager.connect(websocket, user_id)
    try:
        while True:
            # Keep connection alive and receive any client messages
            data = await websocket.receive_text()
            logger.debug(f"Received from {user_id}: {data}")
    except WebSocketDisconnect:
        manager.disconnect(websocket, user_id)
    except Exception as e:
        logger.error(f"WebSocket error for {user_id}: {e}")
        manager.disconnect(websocket, user_id)

# WebSocket endpoint for interactive chat
@app.websocket("/ws/chat")
async def websocket_chat(websocket: WebSocket, user_id: str, session_id: str):
    await manager.connect(websocket, f"{user_id}:{session_id}")
    try:
        while True:
            # Receive message from client
            message = await websocket.receive_json()
            
            # Process with concierge agent
            from agents.concierge_agent import ConciergeAgent
            agent = ConciergeAgent()
            response = await agent.process_message(
                message=message.get("message"),
                user_id=user_id,
                session_id=session_id,
                context=message.get("context", {})
            )
            
            # Send response back
            await websocket.send_json(response)
            
    except WebSocketDisconnect:
        manager.disconnect(websocket, f"{user_id}:{session_id}")
    except Exception as e:
        logger.error(f"Chat WebSocket error for {user_id}: {e}")
        manager.disconnect(websocket, f"{user_id}:{session_id}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )
