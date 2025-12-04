"""
Orbis Stories Backend API
Proxy server for fetching data from BCause, DemocraticReflection, and PolisORBIS
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
import requests
import logging
import os

# Load environment variables from .env file
load_dotenv()

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# API Base URLs
POLIS_BASE_URL = os.getenv('POLIS_BASE_URL', 'https://polisorbis.copernicani.it/api/v3')
BCAUSE_BASE_URL = os.getenv('BCAUSE_BASE_URL', 'https://bcause-ai-enhancement.services/orbis-bcause-api')
DR_BASE_URL = os.getenv('DR_BASE_URL', 'https://api.democraticreflection.example.com')

# BCause requires Bearer token authentication
BCAUSE_AUTH_TOKEN = os.getenv('BCAUSE_AUTH_TOKEN')

# Log configuration on startup
logger.info(f"Polis Base URL: {POLIS_BASE_URL}")
logger.info(f"BCause Base URL: {BCAUSE_BASE_URL}")
logger.info(f"DR Base URL: {DR_BASE_URL}")
logger.info(f"BCause Auth Token: {'✓ Set' if BCAUSE_AUTH_TOKEN else '✗ Not Set'}")


@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({'status': 'ok', 'service': 'orbis-stories-backend'}), 200


# ===== PolisORBIS Endpoints =====

@app.route('/api/polis/conversations/<conversation_id>', methods=['GET'])
def get_polis_conversation(conversation_id):
    """Fetch PolisORBIS conversation metadata"""
    try:
        logger.info(f"Fetching PolisORBIS conversation: {conversation_id}")

        url = f"{POLIS_BASE_URL}/conversations"
        params = {'conversation_id': conversation_id}

        response = requests.get(url, params=params, timeout=30)
        response.raise_for_status()

        data = response.json()
        logger.info(f"Successfully fetched conversation {conversation_id}")

        return jsonify(data), 200

    except requests.exceptions.RequestException as e:
        logger.error(f"Error fetching conversation {conversation_id}: {str(e)}")
        return jsonify({
            'error': 'Failed to fetch conversation',
            'message': str(e)
        }), 500


@app.route('/api/polis/comments/<conversation_id>', methods=['GET'])
def get_polis_comments(conversation_id):
    """Fetch PolisORBIS comments"""
    try:
        logger.info(f"Fetching PolisORBIS comments for conversation: {conversation_id}")

        url = f"{POLIS_BASE_URL}/comments"
        params = {
            'conversation_id': conversation_id,
            'moderation': 'true',
            'mod_gt': '-1',
            'include_voting_patterns': 'true'
        }

        response = requests.get(url, params=params, timeout=30)
        response.raise_for_status()

        data = response.json()
        logger.info(f"Successfully fetched {len(data) if isinstance(data, list) else 'N/A'} comments")

        return jsonify(data), 200

    except requests.exceptions.RequestException as e:
        logger.error(f"Error fetching comments for {conversation_id}: {str(e)}")
        return jsonify({
            'error': 'Failed to fetch comments',
            'message': str(e)
        }), 500


@app.route('/api/polis/math/<conversation_id>', methods=['GET'])
def get_polis_math(conversation_id):
    """Fetch PolisORBIS PCA/math data"""
    try:
        logger.info(f"Fetching PolisORBIS math data for conversation: {conversation_id}")

        url = f"{POLIS_BASE_URL}/math/pca2"
        params = {
            'conversation_id': conversation_id,
            'lastVoteTimestamp': '0'
        }

        response = requests.get(url, params=params, timeout=30)
        response.raise_for_status()

        data = response.json()
        logger.info(f"Successfully fetched math data for {conversation_id}")

        return jsonify(data), 200

    except requests.exceptions.RequestException as e:
        logger.error(f"Error fetching math data for {conversation_id}: {str(e)}")
        return jsonify({
            'error': 'Failed to fetch math data',
            'message': str(e)
        }), 500


@app.route('/api/polis/full/<conversation_id>', methods=['GET'])
def get_polis_full(conversation_id):
    """Fetch all PolisORBIS data (conversation, comments, math) in one request"""
    try:
        logger.info(f"Fetching full PolisORBIS data for conversation: {conversation_id}")

        # Fetch all three endpoints
        conversation_url = f"{POLIS_BASE_URL}/conversations"
        comments_url = f"{POLIS_BASE_URL}/comments"
        math_url = f"{POLIS_BASE_URL}/math/pca2"

        # Fetch conversation metadata
        conv_response = requests.get(
            conversation_url,
            params={'conversation_id': conversation_id},
            timeout=30
        )
        conv_response.raise_for_status()
        conversation_data = conv_response.json()

        # Fetch comments
        comments_response = requests.get(
            comments_url,
            params={
                'conversation_id': conversation_id,
                'moderation': 'true',
                'mod_gt': '-1',
                'include_voting_patterns': 'true'
            },
            timeout=30
        )
        comments_response.raise_for_status()
        comments_data = comments_response.json()

        # Fetch math data (may fail, that's ok)
        math_data = None
        try:
            math_response = requests.get(
                math_url,
                params={
                    'conversation_id': conversation_id,
                    'lastVoteTimestamp': '0'
                },
                timeout=30
            )
            math_response.raise_for_status()
            math_data = math_response.json()
        except Exception as e:
            logger.warning(f"Math data not available for {conversation_id}: {str(e)}")

        result = {
            'conversation': conversation_data,
            'comments': comments_data,
            'math': math_data
        }

        logger.info(f"Successfully fetched full data for {conversation_id}")
        return jsonify(result), 200

    except requests.exceptions.RequestException as e:
        logger.error(f"Error fetching full data for {conversation_id}: {str(e)}")
        return jsonify({
            'error': 'Failed to fetch full conversation data',
            'message': str(e)
        }), 500


# ===== BCause Endpoints =====

def get_bcause_headers():
    """Get headers for BCause API requests"""
    headers = {}
    if BCAUSE_AUTH_TOKEN:
        headers['Authorization'] = f'Bearer {BCAUSE_AUTH_TOKEN}'
    return headers


@app.route('/api/bcause/discussions', methods=['GET'])
def get_bcause_discussions():
    """Fetch all BCause discussions"""
    try:
        logger.info("Fetching all BCause discussions")

        url = f"{BCAUSE_BASE_URL}/getDiscussionsV2"
        response = requests.get(url, headers=get_bcause_headers(), timeout=30)
        response.raise_for_status()

        data = response.json()
        logger.info(f"Successfully fetched {len(data) if isinstance(data, list) else 'N/A'} discussions")

        return jsonify(data), 200

    except requests.exceptions.RequestException as e:
        logger.error(f"Error fetching BCause discussions: {str(e)}")
        return jsonify({
            'error': 'Failed to fetch discussions',
            'message': str(e)
        }), 500


@app.route('/api/bcause/contributions/<discussion_id>', methods=['GET'])
def get_bcause_contributions(discussion_id):
    """Fetch BCause contributions for a discussion"""
    try:
        logger.info(f"Fetching BCause contributions for discussion: {discussion_id}")

        url = f"{BCAUSE_BASE_URL}/getContributionsV2"
        params = {'debateId': discussion_id}
        response = requests.get(url, params=params, headers=get_bcause_headers(), timeout=30)
        response.raise_for_status()

        data = response.json()
        logger.info(f"Successfully fetched {len(data) if isinstance(data, list) else 'N/A'} contributions")

        return jsonify(data), 200

    except requests.exceptions.RequestException as e:
        logger.error(f"Error fetching contributions for {discussion_id}: {str(e)}")
        return jsonify({
            'error': 'Failed to fetch contributions',
            'message': str(e)
        }), 500


@app.route('/api/bcause/participants/<discussion_id>', methods=['GET'])
def get_bcause_participants(discussion_id):
    """Fetch BCause participants for a discussion"""
    try:
        logger.info(f"Fetching BCause participants for discussion: {discussion_id}")

        url = f"{BCAUSE_BASE_URL}/getParticipantsV2"
        params = {'debateId': discussion_id}
        response = requests.get(url, params=params, headers=get_bcause_headers(), timeout=30)
        response.raise_for_status()

        data = response.json()
        logger.info(f"Successfully fetched {len(data) if isinstance(data, list) else 'N/A'} participants")

        return jsonify(data), 200

    except requests.exceptions.RequestException as e:
        logger.error(f"Error fetching participants for {discussion_id}: {str(e)}")
        return jsonify({
            'error': 'Failed to fetch participants',
            'message': str(e)
        }), 500


@app.route('/api/bcause/analysis/<discussion_id>', methods=['GET'])
def get_bcause_analysis(discussion_id):
    """Fetch BCause analysis for a discussion"""
    try:
        logger.info(f"Fetching BCause analysis for discussion: {discussion_id}")

        url = f"{BCAUSE_BASE_URL}/discussion/{discussion_id}/analysis"
        response = requests.get(url, headers=get_bcause_headers(), timeout=30)
        response.raise_for_status()

        data = response.json()
        logger.info(f"Successfully fetched analysis for discussion {discussion_id}")

        return jsonify(data), 200

    except requests.exceptions.RequestException as e:
        logger.error(f"Error fetching analysis for {discussion_id}: {str(e)}")
        return jsonify({
            'error': 'Failed to fetch analysis',
            'message': str(e)
        }), 500


@app.route('/api/bcause/full/<discussion_id>', methods=['GET'])
def get_bcause_full(discussion_id):
    """Fetch all BCause data (contributions and participants) in one request"""
    try:
        logger.info(f"Fetching full BCause data for discussion: {discussion_id}")

        # Fetch contributions
        contributions_url = f"{BCAUSE_BASE_URL}/getContributionsV2"
        contributions_response = requests.get(
            contributions_url,
            params={'debateId': discussion_id},
            headers=get_bcause_headers(),
            timeout=30
        )
        contributions_response.raise_for_status()
        contributions_data = contributions_response.json()

        # Fetch participants
        participants_url = f"{BCAUSE_BASE_URL}/getParticipantsV2"
        participants_response = requests.get(
            participants_url,
            params={'debateId': discussion_id},
            headers=get_bcause_headers(),
            timeout=30
        )
        participants_response.raise_for_status()
        participants_data = participants_response.json()

        result = {
            'discussion_id': discussion_id,
            'contributions': contributions_data,
            'participants': participants_data
        }

        logger.info(f"Successfully fetched full data for discussion {discussion_id}")
        return jsonify(result), 200

    except requests.exceptions.RequestException as e:
        logger.error(f"Error fetching full data for {discussion_id}: {str(e)}")
        return jsonify({
            'error': 'Failed to fetch full discussion data',
            'message': str(e)
        }), 500


# ===== DemocraticReflection Endpoints =====

# NOTE: The democratic-reflection-events.web.app appears to be a frontend application
# If file fetching fails, the files might be stored in Firebase Storage with different URLs
# You may need to use Firebase Storage URLs directly or a different API endpoint
DR_FILES_BASE_URL = 'https://democratic-reflection-events.web.app/events'

# Available file types for DR events
DR_AVAILABLE_FILES = ['analysis.json', 'transcript.json', 'reflections.csv', 'cards.json']

@app.route('/api/dr/events/<event_id>', methods=['GET'])
def get_dr_event(event_id):
    """Get metadata about a DR event"""
    try:
        logger.info(f"Fetching DR event: {event_id}")

        # Return available files for this event
        return jsonify({
            'id': event_id,
            'title': f'DR Event {event_id}',
            'availableFiles': DR_AVAILABLE_FILES,
            'filesUrl': f'{DR_FILES_BASE_URL}/{event_id}/files',
            'metadata': {
                'source': 'DemocraticReflection',
                'eventId': event_id,
            }
        }), 200

    except Exception as e:
        logger.error(f"Error fetching DR event {event_id}: {str(e)}")
        return jsonify({
            'error': 'Failed to fetch event',
            'message': str(e)
        }), 500


@app.route('/api/dr/events/<event_id>/files/<filename>', methods=['GET'])
def get_dr_file(event_id, filename):
    """Fetch a specific file from a DR event"""
    try:
        logger.info(f"Fetching DR file: {filename} for event: {event_id}")

        # Validate filename
        if filename not in DR_AVAILABLE_FILES:
            return jsonify({
                'error': 'Invalid filename',
                'message': f'File must be one of: {", ".join(DR_AVAILABLE_FILES)}'
            }), 400

        url = f"{DR_FILES_BASE_URL}/{event_id}/files/{filename}"
        logger.info(f"Fetching from URL: {url}")

        response = requests.get(url, timeout=30)
        response.raise_for_status()

        # Check if we're getting HTML instead of the actual file
        content_type = response.headers.get('content-type', '').lower()
        if 'text/html' in content_type:
            logger.error(f"Received HTML instead of file content for {filename}")
            return jsonify({
                'error': 'File not accessible',
                'message': f'The URL returned HTML (likely a web app) instead of the file. The files may be in Firebase Storage or require different access URLs. Please provide the correct direct file URLs.',
                'url_tried': url,
                'content_type': content_type
            }), 404

        # Return the data with appropriate content type
        if filename.endswith('.json'):
            try:
                data = response.json()
                return jsonify(data), 200
            except ValueError as e:
                logger.error(f"Failed to parse JSON from {filename}: {str(e)}")
                return jsonify({
                    'error': 'Invalid JSON',
                    'message': f'Could not parse JSON from response: {str(e)}'
                }), 500
        elif filename.endswith('.csv'):
            return response.text, 200, {'Content-Type': 'text/csv'}
        else:
            return response.text, 200

    except requests.exceptions.RequestException as e:
        logger.error(f"Error fetching DR file {filename} for event {event_id}: {str(e)}")
        return jsonify({
            'error': 'Failed to fetch file',
            'message': str(e)
        }), 500


@app.route('/api/dr/events/<event_id>/files', methods=['GET'])
def get_dr_all_files(event_id):
    """Fetch all available files for a DR event in one request"""
    try:
        logger.info(f"Fetching all DR files for event: {event_id}")

        result = {
            'eventId': event_id,
            'files': {}
        }

        # Fetch all files, but don't fail if some are missing
        for filename in DR_AVAILABLE_FILES:
            try:
                url = f"{DR_FILES_BASE_URL}/{event_id}/files/{filename}"
                response = requests.get(url, timeout=30)
                response.raise_for_status()

                if filename.endswith('.json'):
                    result['files'][filename] = response.json()
                elif filename.endswith('.csv'):
                    result['files'][filename] = response.text
                else:
                    result['files'][filename] = response.text

            except Exception as e:
                logger.warning(f"Could not fetch {filename}: {str(e)}")
                result['files'][filename] = None

        logger.info(f"Successfully fetched files for event {event_id}")
        return jsonify(result), 200

    except Exception as e:
        logger.error(f"Error fetching DR files for event {event_id}: {str(e)}")
        return jsonify({
            'error': 'Failed to fetch files',
            'message': str(e)
        }), 500


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
